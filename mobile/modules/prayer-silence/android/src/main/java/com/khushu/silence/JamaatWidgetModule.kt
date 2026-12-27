package com.khushu.silence

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class JamaatWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("JamaatWidget")
    AsyncFunction("publish") { source: String ->
      JamaatWidget.publish(requireNotNull(appContext.reactContext).applicationContext, source)
    }
  }
}
