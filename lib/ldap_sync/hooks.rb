# encoding: utf-8
# Copyright (C) 2011-2013  The Redmine LDAP Sync Authors
#
# This file is part of Redmine LDAP Sync.
#
# Redmine LDAP Sync is free software: you can redistribute it and/or modify
# it under the terms of the GNU General Public License as published by
# the Free Software Foundation, either version 3 of the License, or
# (at your option) any later version.
#
# Redmine LDAP Sync is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU General Public License for more details.
#
# You should have received a copy of the GNU General Public License
# along with Redmine LDAP Sync.  If not, see <http://www.gnu.org/licenses/>.
module LdapSync
  class Hooks < Redmine::Hook::ViewListener

    # Add a question CSS class
    def view_layouts_base_html_head(context = { })
    	stylesheet_link_tag 'ldap_sync.css', :plugin => 'redmine_ldap_sync'
    end

    # Request-triggered scheduler: checks for due synchronizations on every
    # page render (the next-run timestamp stored in the plugin settings keeps
    # parallel workers from running the same sync twice).
    def view_layouts_base_body_bottom(context = { })
      LdapSync::Scheduler.check_and_run_all
      ''
    rescue => e
      Rails.logger.error("LdapSync scheduler hook failed: #{e.message}")
      ''
    end

  end
end