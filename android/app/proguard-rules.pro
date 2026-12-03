# Keep JavaScript bridge methods reachable through Android WebView.
-keepclassmembers class com.solar.explorer3d.** {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class androidx.webkit.** { *; }
