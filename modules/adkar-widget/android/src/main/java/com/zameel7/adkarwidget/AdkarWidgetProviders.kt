package com.zameel7.adkarwidget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle

/** Every widget redraws from the same snapshot, so any update refreshes all of them. */
abstract class AdkarBaseWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
    AdkarWidgetUpdater.updateAll(context)
  }

  // Re-render bitmaps at the new size when the widget is placed or resized.
  override fun onAppWidgetOptionsChanged(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int, newOptions: Bundle) {
    AdkarWidgetUpdater.updateAll(context)
  }

  // Last widget of this kind removed: re-evaluate whether the refresh alarm is still needed.
  override fun onDisabled(context: Context) {
    AdkarWidgetUpdater.updateAll(context)
  }
}

class AdkarNowWidget : AdkarBaseWidget()
class AdkarWeekWidget : AdkarBaseWidget()
class AdkarDhikrWidget : AdkarBaseWidget()

/** Interactive counter: taps arrive as explicit broadcasts from its own PendingIntents. */
class AdkarTasbihWidget : AdkarBaseWidget() {
  companion object {
    const val ACTION_TAP = "com.zameel7.adkarwidget.TASBIH_TAP"
    const val ACTION_RESET = "com.zameel7.adkarwidget.TASBIH_RESET"
    const val ACTION_TARGET = "com.zameel7.adkarwidget.TASBIH_TARGET"
  }

  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      ACTION_TAP -> AdkarPrefs.setTasbihCount(context, AdkarPrefs.tasbihCount(context) + 1)
      ACTION_RESET -> AdkarPrefs.setTasbihCount(context, 0)
      ACTION_TARGET -> {
        val targets = AdkarPrefs.TARGETS
        val i = targets.indexOf(AdkarPrefs.tasbihTarget(context))
        AdkarPrefs.setTasbihTarget(context, targets[(i + 1) % targets.size])
        AdkarPrefs.setTasbihCount(context, 0)
      }
      else -> {
        super.onReceive(context, intent)
        return
      }
    }
    // Only the counter changed: redraw just the tasbih widgets.
    val mgr = AppWidgetManager.getInstance(context)
    val ids = mgr.getAppWidgetIds(ComponentName(context, AdkarTasbihWidget::class.java))
    val dark = AdkarPrefs.snapshot(context)?.dark ?: false
    AdkarWidgetUpdater.updateTasbih(context.applicationContext, mgr, ids, dark)
  }
}

/** Fired at midnight, reminder times and dhikr blocks; reschedules itself via updateAll. */
class AdkarWidgetAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    AdkarWidgetUpdater.updateAll(context)
  }
}
