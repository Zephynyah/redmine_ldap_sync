# encoding: utf-8
# Request-triggered scheduler: runs due LDAP synchronizations without a host
# cron job. check_and_run_all is called from a view hook on every page render;
# the next-run timestamp is claimed *before* the sync thread starts so that
# parallel Puma workers do not run the same synchronization twice.
module LdapSync
  module Scheduler

    FREQUENCIES = {
      'every_15_min' => 15.minutes,
      'every_30_min' => 30.minutes,
      'hourly'       => 1.hour,
      'daily'        => 1.day
    }.freeze

    class << self
      # Computes the next run time according to the setting's frequency
      def next_run_for(setting)
        return nil unless setting.schedule_enabled?

        freq = setting.schedule_frequency.to_s
        now  = Time.current

        case freq
        when 'every_15_min', 'every_30_min'
          interval = FREQUENCIES[freq]
          base = now.change(:min => 0, :sec => 0)
          base += interval while base <= now
          base

        when 'hourly'
          base = now.change(:min => setting.schedule_minute.to_i, :sec => 0)
          base += 1.hour if base <= now
          base

        when 'daily'
          candidate = now.change(:hour => setting.schedule_hour.to_i,
                                 :min  => setting.schedule_minute.to_i,
                                 :sec  => 0)
          candidate += 1.day if candidate <= now
          candidate
        end
      end

      # Runs every due synchronization (one background thread per source)
      def check_and_run_all
        LdapSetting.all.each do |setting|
          next unless setting.active? && setting.schedule_enabled?

          next_run = parse_time(setting.schedule_next_run_at)
          next if next_run.nil? || next_run > Time.current

          # Claim the slot before spawning the thread
          setting.update_schedule_timestamps!(Time.current, next_run_for(setting))

          source = setting.auth_source_ldap
          Thread.new do
            ActiveRecord::Base.connection_pool.with_connection do
              begin
                AuthSourceLdap.running_rake!
                source.sync_groups
                source.sync_users
              rescue => e
                Rails.logger.error("LdapSync scheduler error for #{source.name}: #{e.message}")
                Rails.logger.error(e.backtrace.first(5).join("\n  "))
              end
            end
          end
        end
      rescue => e
        Rails.logger.error("LdapSync scheduler check failed: #{e.message}")
        nil
      end

      private

        def parse_time(value)
          return nil if value.blank?

          (Time.zone || Time).parse(value.to_s)
        rescue ArgumentError
          nil
        end
    end

  end
end
