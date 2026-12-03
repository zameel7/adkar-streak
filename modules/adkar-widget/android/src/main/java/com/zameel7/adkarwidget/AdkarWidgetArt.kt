package com.zameel7.adkarwidget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.util.TypedValue
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Colours shared by every widget. Mirrors the app: brand blue, streak orange. */
class AdkarPalette(dark: Boolean, risk: Boolean = false) {
  val ink: Int
  val muted: Int
  val track: Int
  val blue = 0xFF2196F3.toInt()
  val orange = 0xFFFF9800.toInt()
  val bg: Int
  val chip: Int

  init {
    when {
      risk && dark -> { ink = 0xFFFFE0B2.toInt(); muted = 0xFFFFB74D.toInt(); track = 0x33FFE0B2; bg = R.drawable.adkar_widget_bg_risk_dark }
      risk -> { ink = 0xFF4A2600.toInt(); muted = 0xFF8A5200.toInt(); track = 0x26FF9800; bg = R.drawable.adkar_widget_bg_risk_light }
      dark -> { ink = 0xFFECEDEE.toInt(); muted = 0xFF9BA1A6.toInt(); track = 0xFF3B4247.toInt(); bg = R.drawable.adkar_widget_bg_dark }
      else -> { ink = 0xFF11181C.toInt(); muted = 0xFF687076.toInt(); track = 0xFFE3EAF1.toInt(); bg = R.drawable.adkar_widget_bg_light }
    }
    chip = if (dark) R.drawable.adkar_widget_chip_dark else R.drawable.adkar_widget_chip_light
  }
}

object AdkarWidgetArt {

  private fun sp(context: Context, v: Float) =
    TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, v, context.resources.displayMetrics)

  /**
   * Progress ring. [label] is drawn in the middle when given (e.g. "9/24" or a check).
   * [sizeDp] is the on-screen size; the bitmap is rendered at device density.
   */
  fun ring(
    context: Context,
    sizeDp: Float,
    fraction: Float,
    color: Int,
    track: Int,
    ink: Int,
    label: String?,
    strokeDp: Float = 6f
  ): Bitmap {
    val density = context.resources.displayMetrics.density
    val size = max(1, (sizeDp * density).roundToInt())
    val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val c = Canvas(bmp)
    val stroke = strokeDp * density
    val rect = RectF(stroke / 2, stroke / 2, size - stroke / 2, size - stroke / 2)
    val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = stroke
      strokeCap = Paint.Cap.ROUND
    }
    p.color = track
    c.drawArc(rect, 0f, 360f, false, p)
    val f = fraction.coerceIn(0f, 1f)
    if (f > 0f) {
      p.color = color
      c.drawArc(rect, -90f, 360f * f, false, p)
    }
    if (label != null) {
      val t = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        this.color = ink
        textAlign = Paint.Align.CENTER
        typeface = Typeface.DEFAULT_BOLD
        textSize = min(sp(context, 14f), size * 0.26f)
      }
      val y = size / 2f - (t.descent() + t.ascent()) / 2f
      c.drawText(label, size / 2f, y, t)
    }
    return bmp
  }

  /**
   * Seven split pills (top half morning, bottom half evening) with day letters
   * underneath. Cells: 0 = not done, 1 = in progress (striped), 2 = done.
   */
  fun week(
    context: Context,
    widthDp: Float,
    heightDp: Float,
    cells: List<Pair<Int, Int>>,
    labels: List<String>,
    pal: AdkarPalette
  ): Bitmap {
    val density = context.resources.displayMetrics.density
    val w = max(1, (widthDp * density).roundToInt())
    val h = max(1, (heightDp * density).roundToInt())
    val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val c = Canvas(bmp)

    val text = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      textAlign = Paint.Align.CENTER
      textSize = sp(context, 12f)
    }
    val labelH = text.textSize * 1.4f
    val colW = w / 7f
    val pillW = min(colW * 0.62f, 20f * density)
    val gap = 2f * density
    val top = 0f
    val bottom = h - labelH
    val half = (bottom - top - gap) / 2f
    val r = min(pillW / 2f, 8f * density)
    val fill = Paint(Paint.ANTI_ALIAS_FLAG)

    for (i in 0 until min(7, cells.size)) {
      val cx = colW * i + colW / 2f
      val left = cx - pillW / 2f
      val right = cx + pillW / 2f
      val (m, e) = cells[i]
      drawHalf(c, fill, RectF(left, top, right, top + half), r, true, m, pal, density)
      drawHalf(c, fill, RectF(left, top + half + gap, right, bottom), r, false, e, pal, density)

      val isToday = i == cells.size - 1
      text.color = if (isToday) pal.ink else pal.muted
      text.typeface = if (isToday) Typeface.DEFAULT_BOLD else Typeface.DEFAULT
      c.drawText(labels.getOrElse(i) { "" }, cx, h - text.descent(), text)
    }
    return bmp
  }

  private fun drawHalf(
    c: Canvas, p: Paint, rect: RectF, r: Float, topHalf: Boolean,
    state: Int, pal: AdkarPalette, density: Float
  ) {
    // Round only the outer corners so the two halves read as one pill.
    val radii = if (topHalf) floatArrayOf(r, r, r, r, 2f, 2f, 2f, 2f) else floatArrayOf(2f, 2f, 2f, 2f, r, r, r, r)
    val path = Path().apply { addRoundRect(rect, radii, Path.Direction.CW) }
    p.style = Paint.Style.FILL
    p.color = if (state == 2) pal.blue else pal.track
    c.drawPath(path, p)
    if (state == 1) {
      c.save()
      c.clipPath(path)
      p.color = pal.blue
      p.strokeWidth = 2.5f * density
      p.style = Paint.Style.STROKE
      val step = 6f * density
      var x = rect.left - rect.height()
      while (x < rect.right) {
        c.drawLine(x, rect.bottom, x + rect.height(), rect.top, p)
        x += step
      }
      c.restore()
    }
  }
}
