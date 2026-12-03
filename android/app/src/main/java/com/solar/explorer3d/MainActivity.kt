package com.solar.explorer3d

import android.annotation.SuppressLint
import android.os.Bundle
import android.util.Log
import android.view.View
import android.widget.FrameLayout
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import com.solar.explorer3d.astronomy.AstronomyCoordinateContract
import com.solar.explorer3d.astronomy.AstronomyDatasetRepository
import com.solar.explorer3d.astronomy.AstronomyJavascriptBridge
import com.solar.explorer3d.astronomy.AstronomyStarterEphemerisSeed
import com.solar.explorer3d.catalogue.CelestialCatalogueRepository
import com.solar.explorer3d.data.SolarExplorerDatabase

class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader
    private lateinit var astronomyDatabase: SolarExplorerDatabase

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Android 15+ enforces edge-to-edge. Apply system-bar/cutout insets to
        // the WebView viewport so HTML HUD content cannot sit beneath system UI.
        WindowCompat.setDecorFitsSystemWindows(window, false)

        // Seed the offline astronomy cache from bundled, source-attributed JPL fixtures.
        val coordinateContract = AstronomyCoordinateContract.fromAssets(assets)
        astronomyDatabase = SolarExplorerDatabase(applicationContext)
        val catalogueRepository = CelestialCatalogueRepository(astronomyDatabase)
        catalogueRepository.seedIfEmpty()
        val astronomyRepository = AstronomyDatasetRepository(astronomyDatabase)
        AstronomyStarterEphemerisSeed.seedIfMissing(astronomyRepository, coordinateContract)

        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        val safeAreaRoot = FrameLayout(this).apply {
            setBackgroundColor(android.graphics.Color.rgb(3, 7, 18))
        }
        webView = WebView(this).apply {
            tag = WEB_VIEW_TAG
            setBackgroundColor(android.graphics.Color.rgb(3, 7, 18))
            importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = false
                allowFileAccess = false
                allowContentAccess = false
                javaScriptCanOpenWindowsAutomatically = false
                setSupportMultipleWindows(false)
                mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
                mediaPlaybackRequiresUserGesture = true
                safeBrowsingEnabled = true
            }
            addJavascriptInterface(
                AstronomyJavascriptBridge(astronomyRepository, coordinateContract, catalogueRepository),
                ASTRONOMY_BRIDGE_NAME
            )

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView?,
                    request: WebResourceRequest
                ) = assetLoader.shouldInterceptRequest(request.url)

                override fun shouldOverrideUrlLoading(
                    view: WebView?,
                    request: WebResourceRequest
                ): Boolean {
                    val uri = request.url
                    return uri.host != APP_ASSET_HOST || uri.scheme != "https"
                }

                override fun onReceivedError(
                    view: WebView?,
                    request: WebResourceRequest?,
                    error: android.webkit.WebResourceError?
                ) {
                    super.onReceivedError(view, request, error)
                    if (request?.isForMainFrame == true) {
                        Log.e(TAG, "Web application load failed: " + error?.description)
                    }
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onConsoleMessage(consoleMessage: ConsoleMessage): Boolean {
                    val message = consoleMessage.message() + " (" +
                        consoleMessage.sourceId() + ":" + consoleMessage.lineNumber() + ")"
                    when (consoleMessage.messageLevel()) {
                        ConsoleMessage.MessageLevel.ERROR -> Log.e(TAG, message)
                        ConsoleMessage.MessageLevel.WARNING -> Log.w(TAG, message)
                        else -> Log.d(TAG, message)
                    }
                    return true
                }
            }
        }

        safeAreaRoot.addView(
            webView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )
        ViewCompat.setOnApplyWindowInsetsListener(safeAreaRoot) { _, windowInsets ->
            val safeInsets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val params = webView.layoutParams as FrameLayout.LayoutParams
            if (params.leftMargin != safeInsets.left ||
                params.topMargin != safeInsets.top ||
                params.rightMargin != safeInsets.right ||
                params.bottomMargin != safeInsets.bottom
            ) {
                params.setMargins(
                    safeInsets.left,
                    safeInsets.top,
                    safeInsets.right,
                    safeInsets.bottom
                )
                webView.layoutParams = params
            }
            windowInsets
        }
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        setContentView(safeAreaRoot)
        ViewCompat.requestApplyInsets(safeAreaRoot)
        webView.loadUrl(APP_ENTRY_URL)
    }

    override fun onResume() {
        super.onResume()
        if (::webView.isInitialized) webView.onResume()
    }

    override fun onPause() {
        if (::webView.isInitialized) webView.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            webView.stopLoading()
            webView.loadUrl("about:blank")
            webView.removeAllViews()
            webView.destroy()
        }
        if (::astronomyDatabase.isInitialized) astronomyDatabase.close()
        super.onDestroy()
    }

    companion object {
        private const val TAG = "SolarExplorer"
        private const val WEB_VIEW_TAG = "solar-explorer-webview"
        private const val ASTRONOMY_BRIDGE_NAME = "SolarAstronomy"
        private const val APP_ASSET_HOST = "appassets.androidplatform.net"
        private const val APP_ENTRY_URL =
            "https://appassets.androidplatform.net/assets/web/index.html"
    }
}
