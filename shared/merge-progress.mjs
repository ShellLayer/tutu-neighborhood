// Rebase one page's edits onto the save read inside the current write transaction.
const equal = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b)

function difference(items, subtract) {
  const counts = new Map()
  for (const item of subtract) {
    const key = JSON.stringify(item)
    counts.set(key, (counts.get(key) || 0) + 1)
  }
  return items.filter(item => {
    const key = JSON.stringify(item)
    const count = counts.get(key)
    if (!count) return true
    counts.set(key, count - 1)
    return false
  })
}

function mergeList(before, after, current, path) {
  const removed = difference(before, after)
  const added = difference(after, before)
  const remaining = difference(current, removed)
  if (path !== 'life.diary' && current.length - remaining.length < removed.length) {
    throw Error('这件物品已经在另一页用过啦。')
  }
  const result = remaining.concat(added)
  if (path === 'life.photos' && result.length > 6) throw Error('照片袋装满啦，请先送一张。')
  return path === 'life.diary' ? result.slice(-60) : result
}

function merge(before, after, current, path) {
  if (equal(before, after)) return current
  if (equal(before, current)) return after
  if (path === 'life.schoolTrip' || path === 'life.clinic') {
    throw Error('另一页已经继续了这段游戏，请重新进入。')
  }
  if (path.startsWith('life.bag.') || /^life\.kitchens\.(home|grand)\./.test(path)) {
    const count = current + after - before
    if (count < 0 || count > 99) throw Error('另一页刚用过书包，请再看一下。')
    return count
  }
  if (path === 'demoRoads') {
    const result = {...current}
    for (const key of new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])) {
      if (equal(before?.[key],after?.[key])) continue
      if (after?.[key]) result[key] = after[key]
      else delete result[key]
    }
    return result
  }
  if (path === 'life.papers') {
    // Each open sketch gets its own id on the first edit. Two children can
    // continue the same original independently, even on an HTTP LAN origin.
    const edited = new Map(after.map(paper => [paper.id, paper]))
    const original = new Map(before.map(paper => [paper.id, paper]))
    return current.filter(paper => !original.has(paper.id) || edited.has(paper.id))
      .filter(paper => !edited.has(paper.id) || equal(edited.get(paper.id), original.get(paper.id)))
      .concat(after.filter(paper => !equal(paper, original.get(paper.id))))
  }
  if (path === 'life.board' && Array.isArray(after) && Array.isArray(current)) {
    return after.map((piece, i) => piece === (before?.[i] ?? '') ? current[i] : piece)
  }
  if (Array.isArray(after)) {
    if (['life.album','life.diary','life.breads','life.lunches','life.iceCreams','life.candies','life.drawings','life.photos','life.crafts'].includes(path)) {
      return mergeList(before, after, current, path)
    }
    return after
  }
  if (/^maps\.(demo|amap)\.\w+$/.test(path)) {
    if (equal(before.point, after.point) && !equal(after.point, current.point)) throw Error('另一页改了入口，请重新确认位置。')
    return after
  }
  if (after && typeof after === 'object' && before && current) {
    const result = {...current}
    for (const key of Object.keys(after)) result[key] = merge(before[key], after[key], current[key], path ? path + '.' + key : key)
    return result
  }
  return after
}

export function mergeProgress(before, after, current) {
  return merge(before, after, current, '')
}
