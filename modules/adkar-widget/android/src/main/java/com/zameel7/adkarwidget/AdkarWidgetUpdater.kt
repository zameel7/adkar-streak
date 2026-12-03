package com.zameel7.adkarwidget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.widget.RemoteViews
import java.util.Calendar
import java.util.Locale

object AdkarWidgetUpdater {

  private const val RC_NOW = 10
  private const val RC_MORNING = 11
  private const val RC_EVENING = 12
  private const val RC_WEEK = 13
  private const val RC_DHIKR = 14
  private const val RC_ALARM = 20
  const val RC_TASBIH_TAP = 30
  const val RC_TASBIH_RESET = 31
  const val RC_TASBIH_TARGET = 32

  // ---- intents -------------------------------------------------------------

  /** Opens adkarchamp://morning|evening; +native-intent.tsx maps it to the screen. */
  private fun deepLink(context: Context, path: String, requestCode: Int): PendingIntent {
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse("adkarchamp://$path")).apply {
      setPackage(context.packageName)
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    return PendingIntent.getActivity(
      context, requestCode, intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun launchApp(context: Context, requestCode: Int): PendingIntent? {
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
    launch.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    return PendingIntent.getActivity(
      context, requestCode, launch,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  fun tasbihBroadcast(context: Context, action: String, requestCode: Int): PendingIntent {
    val intent = Intent(context, AdkarTasbihWidget::class.java).setAction(action)
    return PendingIntent.getBroadcast(
      context, requestCode, intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  // ---- rendering -----------------------------------------------------------

  private fun ids(mgr: AppWidgetManager, context: Context, cls: Class<*>) =
    mgr.getAppWidgetIds(ComponentName(context, cls))

  fun updateAll(context: Context) {
    val ctx = context.applicationContext
    val mgr = AppWidgetManager.getInstance(ctx)
    val snap = AdkarPrefs.snapshot(ctx)
    val state = AdkarState.from(snap)

    val now = ids(mgr, ctx, AdkarNowWidget::class.java)
    val week = ids(mgr, ctx, AdkarWeekWidget::class.java)
    val dhikr = ids(mgr, ctx, AdkarDhikrWidget::class.java)
    val tasbih = ids(mgr, ctx, AdkarTasbihWidget::class.java)

    for (id in now) mgr.updateAppWidget(id, renderNow(ctx, state))
    for (id in week) {
      val (w, h) = sizeDp(mgr, id, 320f, 150f)
      mgr.updateAppWidget(id, renderWeek(ctx, state, w, h))
    }
    for (id in dhikr) mgr.updateAppWidget(id, renderDhikr(ctx, state, snap))
    if (tasbih.isNotEmpty()) updateTasbih(ctx, mgr, tasbih, state.dark)

    val placed = now.size + week.size + dhikr.size
    if (placed > 0) scheduleNext(ctx, snap, dhikr.isNotEmpty()) else cancelAlarm(ctx)
  }

  private fun renderNow(ctx: Context, s: AdkarState): RemoteViews {
    val pal = AdkarPalette(s.dark, s.atRisk)
    val rv = RemoteViews(ctx.packageName, R.layout.widget_adkar_now)
    rv.setInt(R.id.now_root, "setBackgroundResource", pal.bg)
    rv.setTextColor(R.id.now_brand, pal.muted)
    rv.setTextViewText(R.id.now_streak, s.streak.toString())
    rv.setTextColor(R.id.now_label, pal.ink)
    rv.setTextColor(R.id.now_status, pal.muted)

    if (!s.hasData) {
      rv.setImageViewBitmap(R.id.now_ring, AdkarWidgetArt.ring(ctx, 60f, 0f, pal.blue, pal.track, pal.ink, null))
      rv.setImageViewResource(R.id.now_icon, R.drawable.adkar_widget_ic_sun)
      rv.setTextViewText(R.id.now_label, "Adkar Champ")
      rv.setTextViewText(R.id.now_status, "Open the app to begin")
      styleCta(rv, R.id.now_cta, "Open", pal, primary = true)
      launchApp(ctx, RC_NOW)?.let { rv.setOnClickPendingIntent(R.id.now_root, it) }
      return rv
    }

    val evening = s.eveningFocus
    val read = if (evening) s.eveningRead else s.morningRead
    val total = if (evening) s.eveningTotal else s.morningTotal
    val fraction = if (s.allDone) 1f else read.toFloat() / total.coerceAtLeast(1)
    val ringLabel = when {
      s.allDone -> "✓"
      else -> "$read/$total"
    }
    val ringColor = if (s.atRisk) pal.orange else pal.blue
    rv.setImageViewBitmap(R.id.now_ring, AdkarWidgetArt.ring(ctx, 60f, fraction, ringColor, pal.track, pal.ink, ringLabel))
    rv.setImageViewResource(
      R.id.now_icon,
      if (s.allDone || evening) R.drawable.adkar_widget_ic_moon else R.drawable.adkar_widget_ic_sun
    )

    val label = when {
      s.allDone -> "Done for today"
      evening -> "Evening adkar"
      else -> "Morning adkar"
    }
    val status = when {
      s.allDone -> "Next: morning, after Fajr"
      s.atRisk -> "Keep your ${s.streak}-day streak"
      read > 0 -> "$read of $total read"
      !evening && s.morningDone.not() && s.eveningDone -> "Evening done"
      else -> "Not started yet"
    }
    val cta = when {
      s.allDone -> "Open app"
      s.atRisk -> "Read evening adkar"
      read > 0 -> "Continue"
      else -> "Start"
    }
    rv.setTextViewText(R.id.now_label, label)
    rv.setTextViewText(R.id.now_status, status)
    styleCta(rv, R.id.now_cta, cta, pal, primary = !s.allDone, risk = s.atRisk)

    val click = if (s.allDone) launchApp(ctx, RC_NOW)
    else deepLink(ctx, if (evening) "evening" else "morning", RC_NOW)
    click?.let { rv.setOnClickPendingIntent(R.id.now_root, it) }
    return rv
  }

  private fun styleCta(rv: RemoteViews, id: Int, text: String, pal: AdkarPalette, primary: Boolean, risk: Boolean = false) {
    rv.setTextViewText(id, text)
    when {
      risk -> { rv.setInt(id, "setBackgroundResource", R.drawable.adkar_widget_chip_orange); rv.setTextColor(id, 0xFFFFFFFF.toInt()) }
      primary -> { rv.setInt(id, "setBackgroundResource", R.drawable.adkar_widget_chip_blue); rv.setTextColor(id, 0xFFFFFFFF.toInt()) }
      else -> { rv.setInt(id, "setBackgroundResource", pal.chip); rv.setTextColor(id, pal.ink) }
    }
  }

  private fun renderWeek(ctx: Context, s: AdkarState, wDp: Float, hDp: Float): RemoteViews {
    val pal = AdkarPalette(s.dark, s.atRisk)
    val rv = RemoteViews(ctx.packageName, R.layout.widget_adkar_week)
    rv.setInt(R.id.week_root, "setBackgroundResource", pal.bg)
    rv.setTextViewText(R.id.week_streak, s.streak.toString())
    rv.setTextColor(R.id.week_streak, pal.ink)
    rv.setTextViewText(
      R.id.week_sub,
      when {
        !s.hasData -> "Open the app to begin"
        s.atRisk -> if (s.streak == 1) "day, at risk" else "days, at risk"
        s.streak == 1 -> "day in a row"
        else -> "days in a row"
      }
    )
    rv.setTextColor(R.id.week_sub, pal.muted)
    rv.setTextViewText(R.id.week_hijri, s.hijri.ifEmpty { AdkarHijri.label() })
    rv.setTextColor(R.id.week_hijri, pal.muted)

    // Right column is 62% of the content width, minus the 12dp gutter; buttons take ~34dp.
    val inner = wDp - 28f
    val colW = (inner * 0.62f - 12f).coerceAtLeast(120f)
    val colH = (hDp - 28f - 34f).coerceAtLeast(48f)
    rv.setImageViewBitmap(R.id.week_days, AdkarWidgetArt.week(ctx, colW, colH, s.week, s.weekLabels, pal))

    // Highlight the period that's due; the other button stays quiet.
    val morningDue = s.hasData && !s.morningDone && !s.eveningFocus
    val eveningDue = s.hasData && !s.eveningDone && s.eveningFocus
    styleCta(rv, R.id.week_morning, if (s.morningDone) "Morning ✓" else "Morning", pal, primary = morningDue)
    styleCta(rv, R.id.week_evening, if (s.eveningDone) "Evening ✓" else "Evening", pal, primary = eveningDue, risk = s.atRisk)

    rv.setOnClickPendingIntent(R.id.week_morning, deepLink(ctx, "morning", RC_MORNING))
    rv.setOnClickPendingIntent(R.id.week_evening, deepLink(ctx, "evening", RC_EVENING))
    launchApp(ctx, RC_WEEK)?.let { rv.setOnClickPendingIntent(R.id.week_root, it) }
    return rv
  }

  /** Fallback content when the app hasn't written a snapshot yet. */
  private val FALLBACK_DHIKR = listOf(
    AdkarSnapshot.Dhikr("سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ", "Allah is free from imperfection, and all praise is due to Him.", 100),
    AdkarSnapshot.Dhikr("أَسْتَغْفِرُ اللّٰهَ وَأَتُوْبُ إِلَيْهِ", "I seek Allah's forgiveness and turn to Him in repentance.", 100),
    AdkarSnapshot.Dhikr("اللَّهُمَّ صَلِّ وَ سَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ", "O Allah, we ask for your peace and blessings upon our Prophet Muhammad.", 10)
  )

  /** Same dhikr for a 3-hour block of the day, different the next block. */
  private fun dhikrSlot(now: Calendar = Calendar.getInstance()): Int =
    now.get(Calendar.DAY_OF_YEAR) * 8 + now.get(Calendar.HOUR_OF_DAY) / 3

  private fun renderDhikr(ctx: Context, s: AdkarState, snap: AdkarSnapshot?): RemoteViews {
    val pal = AdkarPalette(s.dark)
    val list = snap?.dhikr?.takeIf { it.isNotEmpty() } ?: FALLBACK_DHIKR
    val d = list[dhikrSlot() % list.size]
    val rv = RemoteViews(ctx.packageName, R.layout.widget_adkar_dhikr)
    rv.setInt(R.id.dhikr_root, "setBackgroundResource", pal.bg)
    rv.setTextViewText(R.id.dhikr_ar, d.ar)
    rv.setTextColor(R.id.dhikr_ar, pal.ink)
    rv.setTextViewText(R.id.dhikr_tr, d.tr)
    rv.setTextColor(R.id.dhikr_tr, pal.muted)
    rv.setTextViewText(R.id.dhikr_count, "×${d.n}")
    val click = if (s.hasData && !s.allDone) deepLink(ctx, if (s.eveningFocus) "evening" else "morning", RC_DHIKR)
    else launchApp(ctx, RC_DHIKR)
    click?.let { rv.setOnClickPendingIntent(R.id.dhikr_root, it) }
    return rv
  }

  fun updateTasbih(ctx: Context, mgr: AppWidgetManager, ids: IntArray, dark: Boolean) {
    val pal = AdkarPalette(dark)
    val n = AdkarPrefs.tasbihCount(ctx)
    val target = AdkarPrefs.tasbihTarget(ctx)
    // Count within the current round: 1..target; a finished round shows full until the next tap.
    val inRound = if (n == 0) 0 else ((n - 1) % target) + 1
    val round = if (n == 0) 1 else (n - 1) / target + 1

    for (id in ids) {
      val (w, h) = sizeDp(mgr, id, 150f, 150f)
      val ringDp = (minOf(w, h) - 20f - 50f).coerceIn(60f, 200f)
      val rv = RemoteViews(ctx.packageName, R.layout.widget_adkar_tasbih)
      rv.setInt(R.id.tasbih_root, "setBackgroundResource", pal.bg)
      rv.setImageViewBitmap(
        R.id.tasbih_ring,
        AdkarWidgetArt.ring(ctx, ringDp, inRound.toFloat() / target, pal.blue, pal.track, pal.ink, null, strokeDp = 7f)
      )
      rv.setTextViewText(R.id.tasbih_count, inRound.toString())
      rv.setTextColor(R.id.tasbih_count, pal.ink)
      rv.setTextViewText(R.id.tasbih_sub, if (round > 1) "of $target · round $round" else "of $target")
      rv.setTextColor(R.id.tasbih_sub, pal.muted)
      rv.setTextColor(R.id.tasbih_title, pal.muted)
      rv.setTextViewText(R.id.tasbih_target, "×$target")
      rv.setOnClickPendingIntent(R.id.tasbih_root, tasbihBroadcast(ctx, AdkarTasbihWidget.ACTION_TAP, RC_TASBIH_TAP))
      rv.setOnClickPendingIntent(R.id.tasbih_reset, tasbihBroadcast(ctx, AdkarTasbihWidget.ACTION_RESET, RC_TASBIH_RESET))
      rv.setOnClickPendingIntent(R.id.tasbih_target, tasbihBroadcast(ctx, AdkarTasbihWidget.ACTION_TARGET, RC_TASBIH_TARGET))
      mgr.updateAppWidget(id, rv)
    }
  }

  /** Placed widget size in dp (min width x max height, i.e. portrait), or the fallback before placement. */
  private fun sizeDp(mgr: AppWidgetManager, id: Int, fallbackW: Float, fallbackH: Float): Pair<Float, Float> {
    val opts = mgr.getAppWidgetOptions(id)
    val w = opts?.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0) ?: 0
    val h = opts?.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0) ?: 0
    return Pair(if (w > 0) w.toFloat() else fallbackW, if (h > 0) h.toFloat() else fallbackH)
  }

  // ---- refresh alarms ------------------------------------------------------

  private fun alarmIntent(ctx: Context): PendingIntent = PendingIntent.getBroadcast(
    ctx, RC_ALARM, Intent(ctx, AdkarWidgetAlarmReceiver::class.java),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  /**
   * Wake at the next moment the widgets change on their own: midnight (new day),
   * the morning and evening reminder times (period switch, streak-at-risk), and
   * the next 3-hour block when a dhikr widget is placed. Inexact on purpose:
   * no exact-alarm permission, and a few minutes late is fine.
   */
  private fun scheduleNext(ctx: Context, snap: AdkarSnapshot?, dhikr: Boolean) {
    val now = Calendar.getInstance()
    val candidates = mutableListOf<Long>()

    fun at(dayOffset: Int, minutes: Int): Long = (now.clone() as Calendar).apply {
      add(Calendar.DAY_OF_YEAR, dayOffset)
      set(Calendar.HOUR_OF_DAY, minutes / 60)
      set(Calendar.MINUTE, minutes % 60)
      set(Calendar.SECOND, 5)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis

    candidates.add(at(1, 0))
    for (m in listOfNotNull(snap?.morningMinutes, snap?.eveningMinutes)) {
      val today = at(0, m)
      candidates.add(if (today > now.timeInMillis) today else at(1, m))
    }
    if (dhikr) {
      val nextBlock = (now.get(Calendar.HOUR_OF_DAY) / 3 + 1) * 3
      candidates.add(if (nextBlock >= 24) at(1, 0) else at(0, nextBlock * 60))
    }
    val next = candidates.filter { it > now.timeInMillis }.minOrNull() ?: return

    val am = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      am.setAndAllowWhileIdle(AlarmManager.RTC, next, alarmIntent(ctx))
    } else {
      am.set(AlarmManager.RTC, next, alarmIntent(ctx))
    }
  }

  private fun cancelAlarm(ctx: Context) {
    val am = ctx.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
    am.cancel(alarmIntent(ctx))
  }

  // ---- pinning -------------------------------------------------------------

  fun canPin(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false
    return AppWidgetManager.getInstance(context).isRequestPinAppWidgetSupported
  }

  fun requestPin(context: Context, kind: String): Boolean {
    if (!canPin(context)) return false
    val cls = when (kind.lowercase(Locale.US)) {
      "now" -> AdkarNowWidget::class.java
      "week" -> AdkarWeekWidget::class.java
      "dhikr" -> AdkarDhikrWidget::class.java
      "tasbih" -> AdkarTasbihWidget::class.java
      else -> return false
    }
    return AppWidgetManager.getInstance(context).requestPinAppWidget(ComponentName(context, cls), null, null)
  }
}
