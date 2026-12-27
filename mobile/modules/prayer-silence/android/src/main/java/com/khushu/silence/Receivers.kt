package com.khushu.silence

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Bundle

internal object StatusUpdates {
  @Volatile var listener: ((Map<String, Any?>) -> Unit)? = null

  fun publish(status: Map<String, Any?>) {
    if (status.isNotEmpty()) listener?.invoke(status)
  }
}

class RuleActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    packageManager.getLaunchIntentForPackage(packageName)?.let { startActivity(it) }
    finish()
  }
}

class BoundaryReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val status = Scheduler(context).run(
      expected = intent.getLongExtra("revision", -1),
      event = intent.action
    )
    StatusUpdates.publish(status)
  }
}

class RecoveryReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    StatusUpdates.publish(Scheduler(context).run(event = intent.action))
  }
}
