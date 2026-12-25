package com.poac.gdcgeofence;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.content.pm.PackageManager;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.android.gms.location.LocationServices;
import org.json.JSONArray;

@CapacitorPlugin(
    name = "GdcGeofence",
    permissions = {
        @Permission(alias = "location", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class GdcGeofencePlugin extends Plugin {
    @PluginMethod
    public void requestPermissions(PluginCall call) {
        if (getPermissionState("location") != com.getcapacitor.PermissionState.GRANTED) {
            requestPermissionForAlias("location", call, "locationPermissionsCallback");
        } else {
            requestNotificationsIfNeeded(call);
        }
    }

    @PermissionCallback
    private void locationPermissionsCallback(PluginCall call) {
        requestNotificationsIfNeeded(call);
    }

    private void requestNotificationsIfNeeded(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != com.getcapacitor.PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "notificationPermissionsCallback");
        } else {
            call.resolve(statusObject());
        }
    }

    @PermissionCallback
    private void notificationPermissionsCallback(PluginCall call) {
        call.resolve(statusObject());
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(statusObject());
    }

    private JSObject statusObject() {
        JSObject result = new JSObject();
        boolean fine = ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        boolean background = Build.VERSION.SDK_INT < 29 || ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED;
        boolean notifications = Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        result.put("hasForegroundLocation", fine);
        result.put("hasBackgroundLocation", background);
        result.put("hasNotifications", notifications);
        return result;
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void startMonitoring(PluginCall call) {
        JSArray branches = call.getArray("branches");
        if (branches == null || branches.length() == 0) {
            call.reject("No valid branch locations were supplied.");
            return;
        }
        JSObject status = statusObject();
        if (!status.optBoolean("hasForegroundLocation") || !status.optBoolean("hasBackgroundLocation")) {
            call.reject("Precise foreground and background location permissions are required.");
            return;
        }
        if (!status.optBoolean("hasNotifications")) {
            call.reject("Notification permission is required.");
            return;
        }
        try {
            JSONArray array = branches;
            int cooldown = call.getInt("cooldownHours", 4);
            GdcGeofenceStore.save(getContext(), array, Math.max(1, Math.min(cooldown, 24)));
            GdcGeofenceStore.register(getContext(), array,
                monitored -> {
                    JSObject result = new JSObject();
                    result.put("monitored", monitored);
                    call.resolve(result);
                },
                error -> call.reject(error));
        } catch (Exception ex) {
            call.reject("Unable to configure branch geofences: " + ex.getMessage());
        }
    }

    @PluginMethod
    public void stopMonitoring(PluginCall call) {
        LocationServices.getGeofencingClient(getContext())
            .removeGeofences(GdcGeofenceStore.pendingIntent(getContext()))
            .addOnCompleteListener(task -> {
                GdcGeofenceStore.clear(getContext());
                call.resolve();
            });
    }
}
