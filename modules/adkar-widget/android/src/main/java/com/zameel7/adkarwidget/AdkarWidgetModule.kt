package com.zameel7.adkarwidget

import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AdkarWidgetModule : Module() {
  private val ctx: Context
    get() = appContext.reactContext?.applicationContext
      ?: throw IllegalStateException("React context unavailable")

  override fun definition() = ModuleDefinition {
    Name("AdkarWidget")

    Function("setSnapshot") { json: String ->
      AdkarPrefs.saveSnapshot(ctx, json)
      AdkarWidgetUpdater.updateAll(ctx)
    }

    Function("canPinWidgets") {
      AdkarWidgetUpdater.canPin(ctx)
    }

    Function("requestPinWidget") { kind: String ->
      AdkarWidgetUpdater.requestPin(ctx, kind)
    }
  }
}
