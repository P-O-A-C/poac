import Foundation
import Capacitor
import CoreLocation
import UserNotifications
import UIKit

@objc(DinaGeofencePlugin)
public class DinaGeofencePlugin: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate, UNUserNotificationCenterDelegate {
    public let identifier = "DinaGeofencePlugin"
    public let jsName = "DinaGeofence"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "requestPermissions", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getStatus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openAppSettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startMonitoring", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopMonitoring", returnType: CAPPluginReturnPromise)
    ]

    private let manager = CLLocationManager()
    private let defaultsKey = "DinaGeofenceBranches"
    private let cooldownKey = "DinaGeofenceCooldownHours"
    private var pendingPermissionCall: CAPPluginCall?

    public override func load() {
        manager.delegate = self
        manager.pausesLocationUpdatesAutomatically = true
        UNUserNotificationCenter.current().delegate = self
        restoreRegionsIfAllowed()
    }

    @objc func requestPermissions(_ call: CAPPluginCall) {
        pendingPermissionCall = call
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { _, _ in
            DispatchQueue.main.async {
                let status = CLLocationManager.authorizationStatus()
                if status == .notDetermined {
                    self.manager.requestAlwaysAuthorization()
                } else if status == .authorizedWhenInUse {
                    self.manager.requestAlwaysAuthorization()
                } else {
                    self.resolveStatus(call)
                }
            }
        }
    }

    @objc func getStatus(_ call: CAPPluginCall) { resolveStatus(call) }

    private func resolveStatus(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            DispatchQueue.main.async {
                let authorization = CLLocationManager.authorizationStatus()
                let foreground = authorization == .authorizedAlways || authorization == .authorizedWhenInUse
                let background = authorization == .authorizedAlways
                let notifications = settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional
                call.resolve([
                    "hasForegroundLocation": foreground,
                    "hasBackgroundLocation": background,
                    "hasNotifications": notifications
                ])
            }
        }
    }

    public func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        handleAuthorizationChange()
    }

    public func locationManager(_ manager: CLLocationManager, didChangeAuthorization status: CLAuthorizationStatus) {
        handleAuthorizationChange()
    }

    private func handleAuthorizationChange() {
        if let call = pendingPermissionCall {
            pendingPermissionCall = nil
            resolveStatus(call)
        }
        restoreRegionsIfAllowed()
    }

    @objc func openAppSettings(_ call: CAPPluginCall) {
        guard let url = URL(string: UIApplication.openSettingsURLString) else { call.reject("Settings URL unavailable"); return }
        DispatchQueue.main.async { UIApplication.shared.open(url); call.resolve() }
    }

    @objc func startMonitoring(_ call: CAPPluginCall) {
        guard CLLocationManager.authorizationStatus() == .authorizedAlways else {
            call.reject("Allow location access at all times in iPhone Settings before enabling branch alerts.")
            return
        }
        guard CLLocationManager.isMonitoringAvailable(for: CLCircularRegion.self) else {
            call.reject("Region monitoring is not available on this iPhone.")
            return
        }
        guard let branches = call.getArray("branches", JSObject.self), !branches.isEmpty else {
            call.reject("No branch coordinates were supplied.")
            return
        }
        let selected = Array(branches.prefix(20))
        manager.monitoredRegions.forEach { manager.stopMonitoring(for: $0) }
        var saved: [[String: Any]] = []
        var registered = 0
        for branch in selected {
            guard let id = branch["id"] as? String,
                  let name = branch["name"] as? String,
                  let latitude = branch["latitude"] as? Double,
                  let longitude = branch["longitude"] as? Double else { continue }
            let requestedRadius = (branch["radiusMeters"] as? Double) ?? 150
            let radius = min(max(requestedRadius, 100), manager.maximumRegionMonitoringDistance)
            guard radius > 0 else { continue }
            let center = CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
            let region = CLCircularRegion(center: center, radius: radius, identifier: id)
            region.notifyOnEntry = true
            region.notifyOnExit = false
            manager.startMonitoring(for: region)
            saved.append(["id": id, "name": name, "latitude": latitude, "longitude": longitude, "radiusMeters": radius])
            registered += 1
        }
        UserDefaults.standard.set(saved, forKey: defaultsKey)
        UserDefaults.standard.set(call.getInt("cooldownHours") ?? 4, forKey: cooldownKey)
        call.resolve(["monitored": registered])
    }

    @objc func stopMonitoring(_ call: CAPPluginCall) {
        manager.monitoredRegions.forEach { manager.stopMonitoring(for: $0) }
        UserDefaults.standard.removeObject(forKey: defaultsKey)
        call.resolve()
    }

    public func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.alert, .sound, .badge])
    }

    public func locationManager(_ manager: CLLocationManager, didEnterRegion region: CLRegion) {
        guard let circular = region as? CLCircularRegion else { return }
        let cooldown = UserDefaults.standard.integer(forKey: cooldownKey)
        let hours = cooldown > 0 ? cooldown : 4
        let key = "DinaGeofenceLastAlert_\(circular.identifier)"
        let now = Date().timeIntervalSince1970
        let last = UserDefaults.standard.double(forKey: key)
        guard last == 0 || now - last >= Double(hours) * 3600 else { return }
        let saved = UserDefaults.standard.array(forKey: defaultsKey) as? [[String: Any]] ?? []
        let name = saved.first(where: { ($0["id"] as? String) == circular.identifier })?["name"] as? String ?? "Dina’s Corner"
        UserDefaults.standard.set(now, forKey: key)
        let content = UNMutableNotificationContent()
        content.title = "Dina’s Corner قريب منك"
        content.body = "أنت بالقرب من فرع \(name). يسعدنا زيارتك!"
        content.sound = .default
        let request = UNNotificationRequest(identifier: "dina-branch-\(circular.identifier)", content: content, trigger: nil)
        UNUserNotificationCenter.current().add(request)
    }

    private func restoreRegionsIfAllowed() {
        guard CLLocationManager.authorizationStatus() == .authorizedAlways,
              let saved = UserDefaults.standard.array(forKey: defaultsKey) as? [[String: Any]] else { return }
        manager.monitoredRegions.forEach { manager.stopMonitoring(for: $0) }
        for item in saved {
            guard let id = item["id"] as? String,
                  let lat = item["latitude"] as? CLLocationDegrees,
                  let lon = item["longitude"] as? CLLocationDegrees,
                  let radius = item["radiusMeters"] as? CLLocationDistance else { continue }
            let region = CLCircularRegion(center: CLLocationCoordinate2D(latitude: lat, longitude: lon), radius: radius, identifier: id)
            region.notifyOnEntry = true
            region.notifyOnExit = false
            manager.startMonitoring(for: region)
        }
    }
}
