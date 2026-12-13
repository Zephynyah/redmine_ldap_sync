require 'redmine'

Redmine::Plugin.register :redmine_ldap_sync do
  name 'Redmine LDAP Sync'
  author 'Ricardo Santos'
  author_url 'https://github.com/thorin'
  description 'Synchronizes Redmine users and groups with LDAP/Active Directory. Redmine 7 / Rails 8 compatible.'
  url 'https://github.com/Zephynyah/redmine_ldap_sync'
  version '3.1.0'
  requires_redmine version_or_higher: '7.0'

  settings default: HashWithIndifferentAccess.new()
  menu :admin_menu, :ldap_sync, { :controller => 'ldap_settings', :action => 'index' }, :caption => :label_ldap_synchronization,
                    :icon => 'server-authentication'
end

# lib/ldap_sync/core_ext patches third-party classes (Net::LDAP,
# ActiveSupport::Cache::FileStore, ActiveRecord::Migration): these files do not
# follow the Zeitwerk file/constant convention, so they are kept out of the
# autoloader and loaded explicitly below.
Rails.autoloaders.main.ignore << File.expand_path('lib/ldap_sync/core_ext', __dir__)

RedmineApp::Application.config.after_initialize do
  Dir[File.expand_path('lib/ldap_sync/core_ext/*.rb', __dir__)].sort.each { |f| require f }

  # Loads lib/ldap_sync/infectors.rb, which includes the infector modules into
  # AuthSourceLdap, User and Group (the sync engine).
  LdapSync::Infectors
end

# hooks
LdapSync::Hooks

