Pod::Spec.new do |s|
  s.name = 'BizPhotoEditor'
  s.version = '1.0.0'
  s.summary = 'Offline photo editor for Biz Bize'
  s.description = 'Bounded local UIKit bitmap renderer'
  s.license = { :type => 'MIT' }
  s.author = 'Biz Bize'
  s.homepage = 'https://github.com/sanlibrk/BizBize'
  s.platform = :ios, '16.4'
  s.source = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
  s.swift_version = '5.9'
end
