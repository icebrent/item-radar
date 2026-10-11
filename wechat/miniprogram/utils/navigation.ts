export function navigationMetrics() {
  const windowInfo = wx.getWindowInfo()
  const menuButton = wx.getMenuButtonBoundingClientRect()
  const statusBarHeight = windowInfo.statusBarHeight ?? 0
  const actionSize = 40
  const capsuleGap = Math.max(menuButton.top - statusBarHeight, 4)
  const navTop = Math.max(statusBarHeight, menuButton.top - (actionSize - menuButton.height) / 2)
  return {
    navTop: Math.round(navTop),
    navHeight: Math.ceil(navTop + actionSize + capsuleGap),
    navRightInset: Math.ceil(windowInfo.windowWidth - menuButton.left + 8),
  }
}
