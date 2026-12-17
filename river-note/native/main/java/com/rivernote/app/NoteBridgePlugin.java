package com.rivernote.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NoteBridgePlugin")
public class NoteBridgePlugin extends Plugin {

    @PluginMethod
    public void getNotes(PluginCall call) {
        String notes = NoteStorageHelper.getNotes(getContext());
        JSObject ret = new JSObject();
        ret.put("value", notes);
        call.resolve(ret);
    }

    @PluginMethod
    public void saveNotes(PluginCall call) {
        String value = call.getString("value");
        NoteStorageHelper.saveNotes(getContext(), value);
        call.resolve();
    }

    @PluginMethod
    public void getCategories(PluginCall call) {
        String categories = NoteStorageHelper.getCategories(getContext());
        JSObject ret = new JSObject();
        ret.put("value", categories);
        call.resolve(ret);
    }

    @PluginMethod
    public void saveCategories(PluginCall call) {
        String value = call.getString("value");
        NoteStorageHelper.saveCategories(getContext(), value);
        call.resolve();
    }

    @PluginMethod
    public void checkOverlayPermission(PluginCall call) {
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            ret.put("value", Settings.canDrawOverlays(getContext()));
        } else {
            ret.put("value", true);
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void requestOverlayPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Intent intent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void toggleFloatingWindow(PluginCall call) {
        Boolean enable = call.getBoolean("enable", false);
        Intent intent = new Intent(getContext(), FloatingWindowService.class);
        if (enable) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(getContext())) {
                call.reject("Missing SYSTEM_ALERT_WINDOW permission");
                return;
            }
            try {
                getContext().startService(intent);
            } catch (SecurityException | IllegalStateException e) {
                call.reject("Unable to start floating window", e);
                return;
            }
        } else {
            getContext().stopService(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void isFloatingWindowEnabled(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("value", FloatingWindowService.isRunning);
        call.resolve(ret);
    }
}
