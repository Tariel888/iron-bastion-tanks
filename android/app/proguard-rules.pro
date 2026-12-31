# Keep WebView JS Bridge methods intact under R8 minification
-keepclassmembers class com.ironbastion.tankassault.MainActivity$NativeBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
-keepattributes *Annotation*
