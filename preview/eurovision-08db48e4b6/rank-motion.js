(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESCTrack = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const COLUMN_X = .52 / .479 * 100;
  const MOBILE_STEP = 36 / 31 * 100;

  // Each contest gets its own immutable geometry. The exported default keeps
  // the calibrated 26-country board byte-for-byte compatible at its endpoints.
  function forCount(count, theme = '2016', overview = false, fitUpload = false) {
    if (!Number.isInteger(count) || count < 1 || count > 300) {
      throw new RangeError('Scoreboard country count must be an integer from 1 to 300.');
    }
    const rowsPerColumn = Math.ceil(count / 2);
    // Copenhagen's touching plates occupy the entire row pitch and have a
    // four-pixel column seam at the measured 1920 x 1080 broadcast size.
    // Country count determines the column split, never the row size or pitch.
    // Thirteen slots per screen is the calibrated 26-country broadcast board.
    // Imported ASC score sheets can have 30 finalists on a single frame.
    const visibleRows = fitUpload ? Math.max(13,Math.min(15,rowsPerColumn)) : 13;
    const rowFraction = theme==='2025-v2' ? 60/67/visibleRows : theme==='2024-v2' ? (overview ? 64/71.5 : 60/75.5)/visibleRows : theme==='2023-v2' ? 64/72 / visibleRows : theme==='2024' ? 56/67 / visibleRows : theme==='2025' ? 60/71 / visibleRows : theme==='2013' ? 36/37 / visibleRows : ['2021','2022'].includes(theme) ? 60/67 / visibleRows : theme==='2023' ? 50/60 / visibleRows : theme==='2019' ? 56/59 / visibleRows : theme==='2017' ? 52/55 / visibleRows : theme==='2018' ? 52/56 / visibleRows : theme==='2010' ? .8846153846 / visibleRows : ['2014','2012','2011','2009'].includes(theme) ? 1 / visibleRows : fitUpload ? .0663 * 13 / visibleRows : .0663;
    const rowWidth = theme==='2025-v2' ? 556/1160 : theme==='2024-v2' ? (overview ? 603/1260 : 564/1183) : theme==='2023-v2' ? 615/1266 : theme==='2024' ? 491/1003 : theme==='2025' ? 506/1039 : theme==='2013' ? 294/596 : theme==='2022' ? 482/980 : theme==='2021' ? 480/976 : theme==='2023' ? .48 : theme==='2019' ? 476/970 : ['2017','2018'].includes(theme) ? 510/1026 : theme==='2010' ? 474/984 : ['2009','2011','2012'].includes(theme) ? .5 : theme === '2014' ? 431 / 868 : .479;
    const columnX = theme==='2025-v2' ? 604/556*100 : theme==='2024-v2' ? (overview ? 658/603 : 619/564)*100 : theme==='2023-v2' ? 652/615*100 : theme==='2024' ? 512/491*100 : theme==='2025' ? 533/506*100 : theme==='2013' ? 302/294*100 : theme==='2022' ? 496/482*100 : theme==='2021' ? 496/480*100 : theme==='2023' ? 520/480*100 : theme==='2019' ? 494/476*100 : ['2017','2018'].includes(theme) ? 516/510*100 : theme==='2010' ? 510/474*100 : ['2009','2011','2012'].includes(theme) ? 100 : theme === '2014' ? 435 / 431 * 100 : COLUMN_X;
    const mobileStep = ['2009','2011'].includes(theme) ? 100 : MOBILE_STEP;
    const DESKTOP_STEP = 1 / visibleRows / rowFraction * 100;
    const geometry = Object.freeze({count, rowsPerColumn, visibleRows, rowFraction, rowWidth});

    function validateIndex(index) {
      if (!Number.isInteger(index) || index < 0 || index >= count) {
        throw new RangeError('Scoreboard index must be an integer from 0 to ' + (count - 1) + '.');
      }
    }

    function percent(value) {
      return String(Number(value.toFixed(8))) + '%';
    }

    function transform(column, slot, mobile) {
      return 'translate(' + percent(mobile ? 0 : column * columnX) + ', ' +
        percent(slot * (mobile ? mobileStep : DESKTOP_STEP)) + ')';
    }

    function transformAt(index, mobile = false) {
      validateIndex(index);
      return transform(mobile ? 0 : Math.floor(index / rowsPerColumn), mobile ? index : index % rowsPerColumn, mobile);
    }

    function travelDuration(from, to, mobile = false) {
      validateIndex(from);
      validateIndex(to);
      if (from === to) return 0;
      const crosses = !mobile && Math.floor(from / rowsPerColumn) !== Math.floor(to / rowsPerColumn);
      const pathSlots = Math.abs(to - from) + Number(crosses);
      // Broadcast-frame calibration: three slots take 600ms; the 18-slot
      // column-wrap route takes 1800ms. There is no extra invisible pause.
      return 360 + 80 * pathSlots;
    }

    // Animate the collapsed award tile, never the full country row. Callers must
    // use the same global easing for tile and neighbor animations. Offsets are
    // geometric path progress; clip the board to hide the off-board handoff.
    function buildTileFrames(from, to, mobile = false) {
      validateIndex(from);
      validateIndex(to);
      const first = {transform: transformAt(from, mobile), opacity: 1, offset: 0};
      const last = {transform: transformAt(to, mobile), opacity: 1, offset: 1};
      if (mobile || Math.floor(from / rowsPerColumn) === Math.floor(to / rowsPerColumn)) return [first, last];

      const ascending = to < from;
      const fromColumn = Math.floor(from / rowsPerColumn);
      const toColumn = Math.floor(to / rowsPerColumn);
      const fromSlot = from % rowsPerColumn;
      const toSlot = to % rowsPerColumn;
      const exitSlot = ascending ? -1 : rowsPerColumn;
      const entrySlot = ascending ? rowsPerColumn : -1;
      const firstDistance = Math.abs(exitSlot - fromSlot);
      const lastDistance = Math.abs(toSlot - entrySlot);
      const exitTime = firstDistance / (firstDistance + lastDistance);
      const exit = transform(fromColumn, exitSlot, false);
      const entry = transform(toColumn, entrySlot, false);

      return [
        first,
        {transform: exit, opacity: 1, offset: exitTime},
        {transform: exit, opacity: 0, offset: exitTime},
        {transform: entry, opacity: 0, offset: exitTime},
        {transform: entry, opacity: 1, offset: exitTime},
        last
      ];
    }

    function bounded(value) {
      return Math.max(0, Math.min(1, value));
    }

    // The nine-award board stays on screen in the simulator, so its new order
    // needs continuous visible travel instead of the television edit. This
    // bulk transition is distinct from the single award's off-board route.
    function buildReorderFrames(from, to, mobile = false) {
      validateIndex(from);
      validateIndex(to);
      const first = {transform: transformAt(from, mobile), clipPath: 'inset(0)', opacity: 1, offset: 0};
      const last = {transform: transformAt(to, mobile), clipPath: 'inset(0)', opacity: 1, offset: 1};
      return [first, last];
    }

    // Hold frames make every neighboring row share the award tile's clock while
    // moving only during its own crossing. Never stagger these with timers.
    function neighborPath(oldPosition, newPosition, start, end, warp, wipeEnd, warpEnd, easing) {
      const frames = [];
      const add = (position, clipPath, offset, localEasing) => {
        const frame = {transform: position, clipPath, offset: bounded(offset)};
        if (localEasing) frame.easing = localEasing;
        if (frames.length && Math.abs(frames[frames.length - 1].offset - frame.offset) < 1e-10) {
          frames[frames.length - 1] = frame;
        } else frames.push(frame);
      };
      add(oldPosition, 'inset(0)', 0);
      add(oldPosition, 'inset(0)', start, easing);
      if (warp) {
        // The outgoing row erases from its left edge. Both end states of the
        // column transfer are fully clipped, including all interpolated frames.
        add(oldPosition, 'inset(0 0 0 100%)', wipeEnd ?? start + (end - start) * .42);
        add(newPosition, 'inset(0 100% 0 0)', warpEnd ?? start + (end - start) * .58);
      }
      add(newPosition, 'inset(0)', end);
      add(newPosition, 'inset(0)', 1);
      return frames;
    }

    function smoothNeighborPath(oldPosition, newPosition, start, end) {
      const halfSlot = (end - start) / 2;
      // Let adjacent rows overlap briefly as the tile passes. A one-slot window
      // at the fastest part of the measured curve is only about 57ms; doubling
      // it gives each row room to accelerate and settle without changing the
      // award tile's path or the overall reveal clock.
      return neighborPath(oldPosition, newPosition,
        bounded(start - halfSlot), bounded(end + halfSlot), false,
        undefined, undefined, 'cubic-bezier(.35,0,.65,1)');
    }

    function buildNeighborFrames(from, to, neighborOld, neighborNew, mobile = false) {
      [from, to, neighborOld, neighborNew].forEach(validateIndex);
      const oldPosition = transformAt(neighborOld, mobile);
      const newPosition = transformAt(neighborNew, mobile);
      if (neighborOld === neighborNew) return neighborPath(oldPosition, newPosition, 0, 1, false);

      const ascending = to < from;
      const affected = ascending ? neighborOld >= to && neighborOld < from : neighborOld > from && neighborOld <= to;
      const ordinaryShift = from !== to && affected && neighborNew === neighborOld + (ascending ? 1 : -1);
      const rowCrosses = !mobile && Math.floor(neighborOld / rowsPerColumn) !== Math.floor(neighborNew / rowsPerColumn);
      // A completed-stage tie can also change unrelated rows. It is not part of
      // this tile's one-slot wave; retain a simple, bounded fallback for it.
      if (!ordinaryShift) return neighborPath(oldPosition, newPosition, 0, 1, rowCrosses);

      const tileCrosses = !mobile && Math.floor(from / rowsPerColumn) !== Math.floor(to / rowsPerColumn);
      if (!tileCrosses) {
        const distance = Math.abs(to - from);
        const start = (ascending ? from - neighborOld - 1 : neighborOld - from - 1) / distance;
        return smoothNeighborPath(oldPosition, newPosition, start, start + 1 / distance);
      }

      const distance = Math.abs(to - from) + 1;
      const slotTime = 1 / distance;
      const firstDistance = ascending ? from % rowsPerColumn + 1 : rowsPerColumn - from % rowsPerColumn;
      const exitTime = firstDistance * slotTime;
      const entryTime = exitTime;
      if (rowCrosses) {
        // Pre-clear the destination column's boundary row while the tile is
        // still approaching the source edge, matching the broadcast handoff.
        const start = bounded(exitTime - 2 * slotTime);
        const wipeEnd = Math.max(exitTime - slotTime, start + slotTime * .35);
        return neighborPath(oldPosition, newPosition,
          start, bounded(entryTime + slotTime), true, wipeEnd, entryTime);
      }

      const inSourceColumn = Math.floor(neighborOld / rowsPerColumn) === Math.floor(from / rowsPerColumn);
      const start = inSourceColumn
        ? (ascending ? from - neighborOld - 1 : neighborOld - from - 1) * slotTime
        : entryTime + (ascending ? rowsPerColumn - 1 - neighborOld : neighborOld - rowsPerColumn) * slotTime;
      return smoothNeighborPath(oldPosition, newPosition, start, start + slotTime);
    }

    return Object.freeze({geometry, forCount, transformAt, travelDuration, buildTileFrames, buildNeighborFrames, buildReorderFrames});
  }

  return forCount(26);
});
