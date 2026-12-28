package com.khushu.silence

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.os.PersistableBundle

// Independent of exact-alarm permission. Android may defer jobs in idle,
// so this never replaces either the exact end or the inexact wakeup.
class ReleaseJob : JobService() {
  override fun onStartJob(params: JobParameters): Boolean {
    val revision = params.extras.getLong("revision", -1)
    val end = params.extras.getLong("end", -1)
    Thread {
      try {
        StatusUpdates.publish(Scheduler(applicationContext, recoveryEnd = end).run(expected = revision))
      } finally {
        jobFinished(params, false)
      }
    }.start()
    return true
  }

  override fun onStopJob(params: JobParameters) = false

  internal companion object {
    private const val ID = 0x4B485553

    fun schedule(context: Context, revision: Long, end: Long) {
      val extras = PersistableBundle().apply {
        putLong("revision", revision)
        putLong("end", end)
      }
      // Allow the ordinary end to cancel this job before it runs.
      val delay = (end - System.currentTimeMillis()).coerceAtLeast(0L) + 1500L
      val job = JobInfo.Builder(ID, ComponentName(context, ReleaseJob::class.java))
        .setExtras(extras).setMinimumLatency(delay).setOverrideDeadline(delay + 500L).build()
      context.getSystemService(JobScheduler::class.java).schedule(job)
    }

    fun cancel(context: Context) {
      context.getSystemService(JobScheduler::class.java).cancel(ID)
    }
  }
}
