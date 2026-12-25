package com.poac.gdcgeofence;

import android.Manifest;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.google.android.gms.location.Geofence;
import com.google.android.gms.location.GeofencingClient;
import com.google.android.gms.location.GeofencingRequest;
import com.google.android.gms.location.LocationServices;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

final class GdcGeofenceStore {
    private static final String PREFS = "gdc_geofence_config";
    private static final String BRANCHES = "branches_json";
    private static final String COOLDOWN = "cooldown_hours";
    private GdcGeofenceStore() {}

    interface Success { void done(int monitored); }
    interface Failure { void fail(String message); }

    static PendingIntent pendingIntent(Context context) {
        Intent intent = new Intent(context, GdcGeofenceBroadcastReceiver.class);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) flags |= PendingIntent.FLAG_MUTABLE;
        return PendingIntent.getBroadcast(context, 9184, intent, flags);
    }

    static void save(Context context, JSONArray branches, int cooldownHours) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(BRANCHES, branches.toString())
            .putInt(COOLDOWN, cooldownHours)
            .apply();
    }

    static JSONArray savedBranches(Context context) {
        String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(BRANCHES, "[]");
        try { return new JSONArray(raw); }
        catch (Exception error) { return new JSONArray(); }
    }

    static int cooldownHours(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(COOLDOWN, 4);
    }

    static void clear(Context context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().apply();
    }

    static void register(Context context, JSONArray branches, Success success, Failure failure) {
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            failure.fail("Precise location permission is not granted.");
            return;
        }
        if (Build.VERSION.SDK_INT >= 29 && ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_BACKGROUND_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            failure.fail("Background location permission is not granted.");
            return;
        }

        List<Geofence> fences = new ArrayList<>();
        int count = 0;
        for (int i = 0; i < branches.length(); i++) {
            JSONObject branch = branches.optJSONObject(i);
            if (branch == null) continue;
            String id = branch.optString("id", "").trim();
            double latitude = branch.optDouble("latitude", Double.NaN);
            double longitude = branch.optDouble("longitude", Double.NaN);
            float radius = (float) branch.optDouble("radiusMeters", 150.0);
            if (id.isEmpty() || !Double.isFinite(latitude) || !Double.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) continue;
            radius = Math.max(100f, Math.min(radius, 1000f));
            fences.add(new Geofence.Builder()
                .setRequestId(id)
                .setCircularRegion(latitude, longitude, radius)
                .setTransitionTypes(Geofence.GEOFENCE_TRANSITION_ENTER)
                .setExpirationDuration(Geofence.NEVER_EXPIRE)
                .build());
            count++;
        }

        if (fences.isEmpty()) {
            failure.fail("No valid branch coordinates were found.");
            return;
        }

        final int monitoredCount = count;
        GeofencingRequest request = new GeofencingRequest.Builder()
            .setInitialTrigger(0)
            .addGeofences(fences)
            .build();
        GeofencingClient client = LocationServices.getGeofencingClient(context);
        client.addGeofences(request, pendingIntent(context))
            .addOnSuccessListener(unused -> success.done(monitoredCount))
            .addOnFailureListener(error -> failure.fail(error.getMessage() == null ? "Google Play services could not register geofences." : error.getMessage()));
    }
}
