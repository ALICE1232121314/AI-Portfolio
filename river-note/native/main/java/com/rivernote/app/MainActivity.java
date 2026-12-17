package com.rivernote.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NoteBridgePlugin.class);
        super.onCreate(savedInstanceState);

        try {
            android.webkit.WebView webView = this.bridge.getWebView();
            if (webView != null) {
                webView.clearCache(true);
                webView.getSettings().setCacheMode(android.webkit.WebSettings.LOAD_NO_CACHE);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
