/*
 * Copyright (C) 2011-2013  The Redmine LDAP Sync Authors
 *
 * This file is part of Redmine LDAP Sync.
 *
 * Redmine LDAP Sync is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Redmine LDAP Sync is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with Redmine LDAP Sync.  If not, see <http://www.gnu.org/licenses/>.
 */
$(function() {
  "use strict";

  function show_options(elem, ambit) {
    var selected = $(elem).val();
    var prefix = '#ldap_attributes div.' + ambit;

    if (selected !== '') {
      $(prefix + '.' + selected).show();
      $(prefix + ':not(.' + selected + ')').hide();
    } else {
      $(prefix).hide();
    }
  }

  function show_dyngroups_ttl(elem) {
    if ($(elem).val() == 'enabled_with_ttl')
      $('#dyngroups-cache-ttl').show();
    else
      $('#dyngroups-cache-ttl').hide();
  }

  show_options($('#ldap_setting_group_membership'), 'membership');
  $('#ldap_setting_group_membership')
    .bind('change keyup', function() { show_options(this, 'membership'); });

  show_options($('#ldap_setting_nested_groups'), 'nested');
  $('#ldap_setting_nested_groups')
    .bind('change keyup', function() { show_options(this, 'nested'); });

  $('#base_settings').bind('change keyup', function() {
    var id = $(this).val();
    if (!base_settings[id]) return;

    var hash = base_settings[id];
    for (var k in hash) if (hash.hasOwnProperty(k)) {
      if (k === 'name' || hash[k] === $('#ldap_setting_' + k).val()) continue;

      $('#ldap_setting_' + k).val(hash[k]).change()
        .effect('highlight', {easing: 'easeInExpo'}, 500);
    }
  });

  show_dyngroups_ttl($('#ldap_setting_dyngroups'));
  $('#ldap_setting_dyngroups')
    .bind('change keyup', function() { show_dyngroups_ttl(this); });

  $('input[name^="ldap_test"]').keydown(function (e) {
    if (e.which == 13) {
      $('#commit-test').click();
      e.preventDefault();
    }
  });

  $('form[id^="edit_ldap_setting"]').submit(function() {
    var current_tab = $('a[id^="tab-"].selected').attr('id').substring(4);
    $('form[id^="edit_ldap_setting"]').append(
      '<input type="hidden" name="tab" value="' + current_tab + '">'
    );
  });

  $('#commit-test')
    .bind('ajax:before', function() {
      var data = $('form[id^="edit_ldap_setting"]').serialize();
      $(this).data('params', data);
    })
    .bind('ajax:success', function(event, data) {
      $('#test-result').text(data);
    });

  // ---- Schedule tab ------------------------------------------------------
  function scheduleHints() {
    var $freq = $('#schedule_frequency');
    if (!$freq.length || !$freq.data('hints')) return {};
    var hints = $freq.data('hints');
    return typeof hints === 'string' ? $.parseJSON(hints) : hints;
  }

  function updateScheduleUI() {
    var $freq = $('#schedule_frequency');
    if (!$freq.length) return;
    var freq = $freq.val();

    if (freq === 'every_15_min' || freq === 'every_30_min') {
      $('#schedule-time-options').hide();
    } else {
      $('#schedule-time-options').show();
    }

    if (freq === 'hourly') {
      $('#schedule-hour-select').hide();
      $('#schedule-hour-colon').hide();
    } else {
      $('#schedule-hour-select').show();
      $('#schedule-hour-colon').show();
    }

    $('#schedule-time-hint').text(scheduleHints()[freq] || '');
  }

  $('#schedule_enabled').bind('change', function() {
    if ($(this).is(':checked')) {
      $('#schedule-options').show();
    } else {
      $('#schedule-options').hide();
    }
  });

  $('#schedule_frequency').bind('change keyup', updateScheduleUI);
  updateScheduleUI();

  // ---- Manual "Run now" --------------------------------------------------
  $('#run-now-btn').bind('click', function(e) {
    e.preventDefault();
    var $btn = $(this);
    var url = $btn.data('run-now-url');
    if (!url) return;

    var token = $('meta[name="csrf-token"]').attr('content');

    $('#run-now-output').text('');
    $('#run-now-result').show();
    $('#run-now-output').text('Starting sync...');
    $('#run-now-spinner').show();
    $btn.css('pointer-events', 'none');

    $.ajax({
      url: url,
      method: 'PUT',
      dataType: 'text',
      headers: { 'X-CSRF-Token': token },
      success: function(data) { $('#run-now-output').text(data || 'No result'); },
      error: function(xhr) { $('#run-now-output').text('Error: HTTP ' + xhr.status); },
      complete: function() {
        $('#run-now-spinner').hide();
        $btn.css('pointer-events', '');
      }
    });
  });

  // ---- Tab switching (the Schedule tab lives outside the main form) ------
  $('.tabs a[id^="tab-"]').bind('click', function() {
    var tabName = $(this).attr('id').substring(4);

    $('.tab-content').hide();
    $('#tab-content-' + tabName).show();

    if (tabName === 'Schedule') {
      $('#main-form-submit').hide();
    } else {
      $('#main-form-submit').show();
    }

    $('.tabs a').removeClass('selected');
    $(this).addClass('selected');
    updateScheduleUI();
    return false;
  });
});