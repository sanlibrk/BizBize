package com.sanlibrk.bizbize_flutter

import android.Manifest
import android.app.NotificationManager
import android.content.pm.PackageManager
import android.os.Build
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private var pending: MethodChannel.Result? = null

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "bizbize/android")
            .setMethodCallHandler { call, result ->
                if (call.method != "requestVisibleLocationNotification") {
                    result.notImplemented()
                } else if (Build.VERSION.SDK_INT < 33 ||
                    checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
                ) {
                    result.success(getSystemService(NotificationManager::class.java).areNotificationsEnabled())
                } else if (pending != null) {
                    result.success(false)
                } else {
                    pending = result
                    requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 6104)
                }
            }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == 6104) {
            pending?.success(grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED)
            pending = null
        }
    }
}
