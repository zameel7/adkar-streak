package com.zameel7.adkarwidget

import android.icu.util.Calendar
import android.icu.util.IslamicCalendar
import android.icu.util.ULocale
import android.os.Build

/**
 * Hijri date for when the app's snapshot is from an earlier day. The app's own
 * label (hijri-now) is preferred whenever it is fresh, so the two rarely differ.
 */
object AdkarHijri {
  private val MONTHS = arrayOf(
    "Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Ula", "Jumada al-Akhirah",
    "Rajab", "Sha'ban", "Ramadan", "Shawwal", "Dhu al-Qadah", "Dhu al-Hijjah"
  )

  fun label(): String {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return ""
    return try {
      val cal = IslamicCalendar(ULocale.ENGLISH)
      cal.calculationType = IslamicCalendar.CalculationType.ISLAMIC_UMALQURA
      val month = MONTHS.getOrNull(cal.get(Calendar.MONTH)) ?: return ""
      "${cal.get(Calendar.DAY_OF_MONTH)} $month ${cal.get(Calendar.YEAR)} AH"
    } catch (e: Exception) {
      ""
    }
  }
}
