package com.solar.explorer3d

import android.webkit.WebView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MainActivitySmokeTest {

    @Test
    fun activityLaunchesAndCreatesLocalWebView() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            scenario.onActivity { activity ->
                val webView = activity.window.decorView
                    .findViewWithTag<WebView>("solar-explorer-webview")
                assertNotNull("The local rendering WebView must be present.", webView)
                assertTrue(
                    "The WebView must be visible.",
                    webView.visibility == android.view.View.VISIBLE
                )
            }
        }
    }
}
