// Makes sure each bundle has an App Store provisioning profile for our own distribution certificate, and installs it.
//
// The App Store Connect key the iOS build uses is an App Manager key. Such a key can make profiles, but not use
// Apple's cloud signing, which is what Xcode's automatic export reaches for. So the build archives as before and then
// exports with manual signing, using the profiles this script makes or finds.
//
//   node tools/ios-profiles/index.mjs <certificate serial> <bundle id>...
//
// Reads ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_PATH (the .p8) from the environment. For each bundle id it prints
// "<bundle id>=<profile name>" on its own line, and installs the profile where Xcode looks for it.
import { createPrivateKey, sign } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const API = "https://api.appstoreconnect.apple.com/v1";

function token() {
  const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH } = process.env;
  if (!ASC_KEY_ID || !ASC_ISSUER_ID || !ASC_KEY_PATH) throw new Error("ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_PATH are needed");
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: "ES256", kid: ASC_KEY_ID, typ: "JWT" });
  const body = b64({ iss: ASC_ISSUER_ID, iat: now, exp: now + 15 * 60, aud: "appstoreconnect-v1" });
  const key = createPrivateKey(readFileSync(ASC_KEY_PATH));
  const sig = sign("sha256", Buffer.from(`${head}.${body}`), { key, dsaEncoding: "ieee-p1363" }).toString("base64url");
  return `${head}.${body}.${sig}`;
}

const auth = token();

async function api(method, path, body) {
  const res = await fetch(path.startsWith("http") ? path : API + path, {
    method,
    headers: { Authorization: `Bearer ${auth}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

const [serial, ...bundles] = process.argv.slice(2);
if (!serial || bundles.length === 0) throw new Error("usage: index.mjs <certificate serial> <bundle id>...");

const certs = await api("GET", "/certificates?filter[certificateType]=DISTRIBUTION&limit=200");
const cert = certs.data.find((c) => c.attributes.serialNumber.toUpperCase() === serial.toUpperCase());
if (!cert) throw new Error(`No distribution certificate with serial ${serial} on this team`);

const dirs = [
  join(homedir(), "Library/MobileDevice/Provisioning Profiles"),
  join(homedir(), "Library/Developer/Xcode/UserData/Provisioning Profiles"),
];
for (const d of dirs) mkdirSync(d, { recursive: true });

for (const identifier of bundles) {
  // filter[identifier] matches by prefix, so pick the exact one.
  const ids = await api("GET", `/bundleIds?filter[identifier]=${encodeURIComponent(identifier)}&limit=200`);
  const bundle = ids.data.find((b) => b.attributes.identifier === identifier);
  if (!bundle) throw new Error(`Bundle id ${identifier} is not registered`);

  // The name carries the certificate, so a new certificate gets new profiles.
  const name = `Adkar Champ App Store ${identifier} ${serial.slice(-6).toUpperCase()}`;
  const existing = await api("GET", `/bundleIds/${bundle.id}/profiles?limit=200`);
  let profile = existing.data.find((p) => p.attributes.name === name);
  // A capability change on the bundle makes its profiles invalid: replace it then.
  if (profile && profile.attributes.profileState !== "ACTIVE") {
    await api("DELETE", `/profiles/${profile.id}`);
    profile = undefined;
  }
  if (!profile) {
    const made = await api("POST", "/profiles", {
      data: {
        type: "profiles",
        attributes: { name, profileType: "IOS_APP_STORE" },
        relationships: {
          bundleId: { data: { type: "bundleIds", id: bundle.id } },
          certificates: { data: [{ type: "certificates", id: cert.id }] },
        },
      },
    });
    profile = made.data;
  }

  const content = Buffer.from(profile.attributes.profileContent, "base64");
  for (const d of dirs) writeFileSync(join(d, `${profile.attributes.uuid}.mobileprovision`), content);
  console.log(`${identifier}=${name}`);
}
