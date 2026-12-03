package com.solar.explorer3d

import android.os.Handler
import android.os.Looper
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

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
                val safeAreaParams = webView.layoutParams as FrameLayout.LayoutParams
                assertTrue("WebView must start below the Android status bar.", safeAreaParams.topMargin > 0)
                assertTrue("WebView must end above the Android navigation bar.", safeAreaParams.bottomMargin > 0)
            }
        }
    }

    @Test
    fun localRenderingPageExposesBothSpacecraftAndFiveCameraModes() {
        val ready = CountDownLatch(1)
        val pageVerified = AtomicBoolean(false)

        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            scenario.onActivity { activity ->
                val webView = activity.window.decorView
                    .findViewWithTag<WebView>("solar-explorer-webview")
                assertNotNull("The local rendering WebView must be present.", webView)

                val handler = Handler(Looper.getMainLooper())
                val verifyPage = object : Runnable {
                    override fun run() {
                        webView.evaluateJavascript(
                            """Boolean(
                                document.querySelector("canvas") &&
                                document.querySelectorAll("[data-camera-mode]").length === 5 &&
                                document.querySelectorAll("[data-spacecraft-id]").length === 2 &&
                                document.querySelector("#spacecraft-label")?.textContent?.includes("DEEP SPACE") &&
                                document.querySelector('meta[name="viewport"]')?.content.includes("viewport-fit=cover") &&
                                document.querySelector("#control-dock")?.classList.contains("collapsed") &&
                                document.querySelector("#dock-toggle")?.getAttribute("aria-expanded") === "false"
                            )"""
                        ) { result ->
                            if (result == "true") {
                                pageVerified.set(true)
                                ready.countDown()
                            } else {
                                handler.postDelayed(this, 250)
                            }
                        }
                    }
                }
                handler.post(verifyPage)
            }

            assertTrue(
                "The packaged WebGL page must load both spacecraft selectors and all five camera modes.",
                ready.await(30, TimeUnit.SECONDS)
            )
            assertTrue("The rendering page should pass its UI assertions.", pageVerified.get())
        }
    }
}
