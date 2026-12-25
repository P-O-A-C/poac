package com.poac.gdcgeofence;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.google.android.gms.location.Geofence;
import com.google.android.gms.location.GeofencingEvent;
import java.util.List;

public class GdcGeofenceBroadcastReceiver extends BroadcastReceiver {
    private static final String CHANNEL = "gdc_branch_alerts";

    @Override
    public void onReceive(Context context, Intent intent) {
        GeofencingEvent event = GeofencingEvent.fromIntent(intent);
        if (event == null || event.hasError() || event.getGeofenceTransition() != Geofence.GEOFENCE_TRANSITION_ENTER) return;
        List<Geofence> triggered = event.getTriggeringGeofences();
        if (triggered == null || triggered.isEmpty()) return;
        for (Geofence fence : triggered) notifyBranch(context, fence.getRequestId());
    }

    private void notifyBranch(Context context, String branchId) {
        long now = System.currentTimeMillis();
        int cooldownHours = GdcGeofenceStore.cooldownHours(context);
        String key = "last_notice_" + branchId;
        long last = context.getSharedPreferences("gdc_geofence_notices", Context.MODE_PRIVATE).getLong(key, 0L);
        if (last > 0 && now - last < cooldownHours * 60L * 60L * 1000L) return;

        String branchName = branchId;
        org.json.JSONArray branches = GdcGeofenceStore.savedBranches(context);
        for (int i = 0; i < branches.length(); i++) {
            org.json.JSONObject item = branches.optJSONObject(i);
            if (item != null && branchId.equals(item.optString("id"))) {
                branchName = item.optString("name", branchId);
                break;
            }
        }

        context.getSharedPreferences("gdc_geofence_notices", Context.MODE_PRIVATE)
            .edit().putLong(key, now).apply();

        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager != null && manager.getNotificationChannel(CHANNEL) == null) {
                manager.createNotificationChannel(new NotificationChannel(CHANNEL, "تنبيهات فروع GRAND DRY CLEAN", NotificationManager.IMPORTANCE_DEFAULT));
            }
        }

        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        PendingIntent contentIntent = launch == null ? null : PendingIntent.getActivity(context, 9185, launch,
            PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle("GRAND DRY CLEAN قريب منك")
            .setContentText("أنت بالقرب من فرع " + branchName + ". يسعدنا زيارتك!")
            .setStyle(new NotificationCompat.BigTextStyle().bigText("أنت بالقرب من فرع " + branchName + ". يسعدنا زيارتك!"))
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true);
        if (contentIntent != null) builder.setContentIntent(contentIntent);

        try {
            NotificationManagerCompat.from(context).notify(branchId.hashCode(), builder.build());
        } catch (SecurityException ignored) {
            // Notification permission may be revoked after geofences were registered.
        }
    }
}
