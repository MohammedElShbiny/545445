package com.herodiabetes.app;

import android.os.Bundle;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        registerPlugin(IsensPlugin.class);
        registerPlugin(GoogleHealthPlugin.class);

        // Safe WebChromeClient to prevent "Either grant() or deny() has been already called" crashes on permission requests
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().setWebChromeClient(new WebChromeClient() {
                @Override
                public void onPermissionRequest(PermissionRequest request) {
                    try {
                        String[] resources = request.getResources();
                        for (String res : resources) {
                            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res) ||
                                PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res) ||
                                PermissionRequest.RESOURCE_MIDI_SYSEX.equals(res) ||
                                PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID.equals(res)) {
                                request.grant(resources);
                                return;
                            }
                        }
                        request.grant(resources);
                    } catch (Exception e) {
                        try {
                            request.deny();
                        } catch (Exception ignored) {}
                    }
                }
            });
        }
    }
}

