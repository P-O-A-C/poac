Pod::Spec.new do |s|
  s.name = 'DinaGeofencePlugin'
  s.version = '1.0.0'
  s.summary = 'Native branch geofencing for Dina’s Corner'
  s.license = { :type => 'MIT' }
  s.homepage = 'https://example.invalid/dina-geofence'
  s.author = 'POAC'
  s.source = { :git => 'https://example.invalid/dina-geofence.git', :tag => s.version.to_s }
  s.source_files = 'ios/Sources/**/*.{swift,h,m,c,cc,mm,cpp}'
  s.ios.deployment_target = '13.0'
  s.dependency 'Capacitor'
  s.swift_version = '5.0'
end
