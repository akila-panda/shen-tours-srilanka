/* Images page: Media Library picker, preview, broken-link check, search, missing filter, counter. */
jQuery(function ($) {
  var $rows = $('[data-shen-row]');
  function count() { $('[data-shen-count]').text($rows.filter(function () { return $(this).find('[data-shen-url]').val().trim(); }).length); }
  function check($row) {
    var url = $row.find('[data-shen-url]').val().trim();
    var $img = $row.find('.shen-thumb img');
    $row.removeClass('is-bad').find('.shen-bad').prop('hidden', true);
    if (!url) return;
    var probe = new Image();
    probe.onload = function () { $img.attr('src', url); };
    probe.onerror = function () { $row.addClass('is-bad').find('.shen-bad').prop('hidden', false); };
    probe.src = url;
  }
  function filter() {
    var q = $('[data-shen-search]').val().toLowerCase().trim();
    var missing = $('[data-shen-missing]').is(':checked');
    $rows.each(function () {
      var $r = $(this);
      var show = (!q || $r.data('key').indexOf(q) > -1) && (!missing || !$r.find('[data-shen-url]').val().trim());
      $r.toggle(show);
    });
  }
  $rows.each(function () { check($(this)); });
  $(document).on('change', '[data-shen-url]', function () { check($(this).closest('tr')); count(); });
  $(document).on('click', '[data-shen-clear]', function () { $(this).siblings('[data-shen-url]').val('').trigger('change'); });
  $(document).on('click', '[data-shen-pick]', function () {
    var $input = $(this).siblings('[data-shen-url]');
    var frame = wp.media({ title: 'Choose a photo', library: { type: 'image' }, multiple: false });
    frame.on('select', function () { $input.val(frame.state().get('selection').first().toJSON().url).trigger('change'); });
    frame.open();
  });
  $('[data-shen-search]').on('input', filter);
  $('[data-shen-missing]').on('change', filter);
});
