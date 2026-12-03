package com.zameel7.adkarwidget

import android.content.Context
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

/** Snapshot written by the app (lib/widget.ts). Parsed with org.json so R8 can't break it. */
data class AdkarSnapshot(
  val date: String,
  val days: Map<String, String>,
  val morningRead: Int,
  val eveningRead: Int,
  val morningTotal: Int,
  val eveningTotal: Int,
  val streak: Int,
  val morningMinutes: Int,
  val eveningMinutes: Int,
  val dark: Boolean,
  val hijri: String,
  val dhikr: List<Dhikr>
) {
  data class Dhikr(val ar: String, val tr: String, val n: Int)

  companion object {
    fun parse(json: String): AdkarSnapshot? = try {
      val o = JSONObject(json)
      val daysObj = o.optJSONObject("days")
      val days = mutableMapOf<String, String>()
      daysObj?.keys()?.forEach { k -> days[k] = daysObj.optString(k, "00") }
      val arr = o.optJSONArray("dhikr")
      val dhikr = mutableListOf<Dhikr>()
      if (arr != null) {
        for (i in 0 until arr.length()) {
          val d = arr.optJSONObject(i) ?: continue
          dhikr.add(Dhikr(d.optString("ar"), d.optString("tr"), d.optInt("n", 1)))
        }
      }
      AdkarSnapshot(
        date = o.getString("date"),
        days = days,
        morningRead = o.optInt("morningRead"),
        eveningRead = o.optInt("eveningRead"),
        morningTotal = o.optInt("morningTotal", 24),
        eveningTotal = o.optInt("eveningTotal", 24),
        streak = o.optInt("streak"),
        morningMinutes = o.optInt("morningMinutes", 5 * 60 + 30),
        eveningMinutes = o.optInt("eveningMinutes", 16 * 60 + 30),
        dark = o.optString("theme") == "dark",
        hijri = o.optString("hijri"),
        dhikr = dhikr
      )
    } catch (e: Exception) {
      null
    }
  }
}

object AdkarPrefs {
  private const val FILE = "adkar_widget"
  private const val KEY_SNAPSHOT = "snapshot"
  private const val KEY_TASBIH_COUNT = "tasbih_count"
  private const val KEY_TASBIH_TARGET = "tasbih_target"

  private fun prefs(context: Context) = context.getSharedPreferences(FILE, Context.MODE_PRIVATE)

  fun saveSnapshot(context: Context, json: String) {
    prefs(context).edit().putString(KEY_SNAPSHOT, json).apply()
  }

  fun snapshot(context: Context): AdkarSnapshot? =
    prefs(context).getString(KEY_SNAPSHOT, null)?.let { AdkarSnapshot.parse(it) }

  fun tasbihCount(context: Context) = prefs(context).getInt(KEY_TASBIH_COUNT, 0)
  fun setTasbihCount(context: Context, n: Int) {
    prefs(context).edit().putInt(KEY_TASBIH_COUNT, n).apply()
  }

  val TARGETS = intArrayOf(33, 99, 100)
  fun tasbihTarget(context: Context) = prefs(context).getInt(KEY_TASBIH_TARGET, 33)
  fun setTasbihTarget(context: Context, t: Int) {
    prefs(context).edit().putInt(KEY_TASBIH_TARGET, t).apply()
  }
}

/**
 * What the widgets should show right now, derived from the snapshot and the
 * device clock. The snapshot may be from an earlier day: the widget must not
 * trust its "done" flags or streak blindly after midnight.
 */
data class AdkarState(
  val hasData: Boolean,
  val morningDone: Boolean,
  val eveningDone: Boolean,
  val morningRead: Int,
  val eveningRead: Int,
  val morningTotal: Int,
  val eveningTotal: Int,
  val streak: Int,
  /** True when the evening adkar is the one to show (morning otherwise). */
  val eveningFocus: Boolean,
  val allDone: Boolean,
  val atRisk: Boolean,
  val dark: Boolean,
  val hijri: String,
  /** Oldest first, today last. Each cell: 0 = not done, 1 = in progress, 2 = done. */
  val week: List<Pair<Int, Int>>,
  val weekLabels: List<String>
) {
  companion object {
    private fun fmt() = SimpleDateFormat("yyyy-MM-dd", Locale.US)

    fun dateKey(cal: Calendar): String = fmt().format(cal.time)

    fun from(snap: AdkarSnapshot?, now: Calendar = Calendar.getInstance()): AdkarState {
      val today = dateKey(now)
      val yCal = (now.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, -1) }
      val yesterday = dateKey(yCal)
      val fresh = snap != null && snap.date == today

      val todayFlags = if (fresh) snap!!.days[today] ?: "00" else "00"
      val mDone = todayFlags.getOrNull(0) == '1'
      val eDone = todayFlags.getOrNull(1) == '1'
      val mRead = if (fresh) snap!!.morningRead else 0
      val eRead = if (fresh) snap!!.eveningRead else 0

      // Streak: trust it for today; carry it over from yesterday only if yesterday was complete.
      val streak = when {
        snap == null -> 0
        fresh -> snap.streak
        snap.date == yesterday && snap.days[yesterday] == "11" -> snap.streak
        else -> 0
      }

      val minutes = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
      val eveningTime = minutes >= (snap?.eveningMinutes ?: (16 * 60 + 30))
      val allDone = mDone && eDone
      val eveningFocus = !allDone && !eDone && (eveningTime || mDone)
      val atRisk = eveningTime && !allDone && streak > 0

      val letters = arrayOf("S", "M", "T", "W", "T", "F", "S")
      val week = mutableListOf<Pair<Int, Int>>()
      val labels = mutableListOf<String>()
      for (i in 6 downTo 0) {
        val c = (now.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, -i) }
        val key = dateKey(c)
        labels.add(letters[c.get(Calendar.DAY_OF_WEEK) - 1])
        if (i == 0) {
          week.add(Pair(cell(mDone, mRead), cell(eDone, eRead)))
        } else {
          val f = snap?.days?.get(key) ?: "00"
          week.add(Pair(if (f.getOrNull(0) == '1') 2 else 0, if (f.getOrNull(1) == '1') 2 else 0))
        }
      }

      return AdkarState(
        hasData = snap != null,
        morningDone = mDone,
        eveningDone = eDone,
        morningRead = mRead,
        eveningRead = eRead,
        morningTotal = snap?.morningTotal ?: 24,
        eveningTotal = snap?.eveningTotal ?: 24,
        streak = streak,
        eveningFocus = eveningFocus,
        allDone = allDone,
        atRisk = atRisk,
        dark = snap?.dark ?: false,
        hijri = if (fresh) snap!!.hijri else "",
        week = week,
        weekLabels = labels
      )
    }

    private fun cell(done: Boolean, read: Int) = when {
      done -> 2
      read > 0 -> 1
      else -> 0
    }
  }
}
