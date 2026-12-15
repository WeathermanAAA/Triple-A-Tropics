// Live boards, jury windows and Studio must agree on the artwork and its cache key.
(function (root) {
  'use strict';
  const malmoCuts = new Set(['au','dk','fi','gb','gr','il','is','mk','mt','no','se']);
  const revisions = {
    'flags-2014':'20261215-plates', 'flags-2019':'20261215-plates',
    'flags-2022':'20261215-plates', 'flags-native':'20261215-plates',
    'flags-2023-v2':'20261212-v2-motion'
  };

  function source(folder, id) {
    const revision = revisions[folder];
    return folder + '/' + id + '.svg' + (revision ? '?v=' + revision : '');
  }

  function folder(theme, id) {
    if (theme === '2024-v2') return malmoCuts.has(id) ? 'flags-2024-v2' : 'flags-2021';
    if (theme === '2025-v2') return 'flags';
    if (theme === '2025') return 'flags-2021';
    if (['2009','2015','2019','2021','2022','2023-v2'].includes(theme)) return 'flags-' + theme;
    return ['2010','2011','2012','2013','2014','2016','2017','2018','2023','2024'].includes(theme)
      ? 'flags-2014' : 'flags-native';
  }

  root.ESCFlags = Object.freeze({source, folder, board: (theme, id) => source(folder(theme, id), id)});
})(window);
