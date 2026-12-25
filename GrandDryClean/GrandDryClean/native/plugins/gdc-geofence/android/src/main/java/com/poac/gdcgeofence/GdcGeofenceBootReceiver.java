package com.poac.gdcgeofence;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import org.json.JSONArray;

public class GdcGeofenceBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) return;
        JSONArray saved = GdcGeofenceStore.savedBranches(context);
        if (saved.length() == 0) return;
        GdcGeofenceStore.register(context, saved, count -> { }, error -> { });
    }
}
