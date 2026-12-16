import { SCRIPT_UPDATED_AT, SCRIPT_VERSION } from '../data/aaCatalog.ts';

export function generateWebSyncLuaScript(
  endpointUrl: string,
  syncKey: string,
  intervalSec = 120,
  showInGameGui = true
): string {
  const endpoint = endpointUrl.trim().replace(/\/$/, '');
  const guiSection = showInGameGui
    ? `
------------------------------------------------------------------
-- 6) MAIN IN-GAME GUI (2K | Top-Center Dynamic Island HUD & Mini Mode)
------------------------------------------------------------------
Hub.HasFullGui = true
Hub.ShowGui = true
Hub.MiniOnly = false
Hub.HudExpanded = false
Hub.HudDragged = false

local MINI_H = 44
local FULL_COLLAPSED_H = 52
local gui = Instance.new("ScreenGui")
gui.Name = "2K_RewardTracker"
gui.ResetOnSpawn = false
gui.DisplayOrder = 85
gui.IgnoreGuiInset = true
pcall(function() gui.Parent = (gethui and gethui()) or PG end)
if not gui.Parent then gui.Parent = PG end

local stash = Instance.new("Frame")
stash.Size = UDim2.fromOffset(1, 1)
stash.BackgroundTransparency = 1
stash.Visible = false
stash.Parent = gui

local function currentBarH()
	return Hub.MiniOnly and MINI_H or FULL_COLLAPSED_H
end

local main = Instance.new("Frame")
main.Size = UDim2.fromOffset(getHudWidth(), currentBarH())
main.AnchorPoint = Vector2.new(0.5, 0)
main.Position = UDim2.new(0.5, 0, 0, getTopOffsetY())
main.BackgroundColor3 = Color3.fromRGB(9, 13, 20)
main.BackgroundTransparency = 0.06
main.BorderSizePixel = 0
main.ClipsDescendants = true
main.Active = true
main.Parent = gui
Hub.MainFrame = main

local mainCorner = Instance.new("UICorner", main)
mainCorner.CornerRadius = UDim.new(0, 22)
local mgrad = Instance.new("UIGradient", main)
mgrad.Rotation = 125
mgrad.Color = ColorSequence.new({
	ColorSequenceKeypoint.new(0, Color3.fromRGB(21, 30, 46)),
	ColorSequenceKeypoint.new(0.55, Color3.fromRGB(11, 16, 25)),
	ColorSequenceKeypoint.new(1, Color3.fromRGB(7, 10, 16)),
})
local mstroke = Instance.new("UIStroke", main)
mstroke.Color = Color3.fromRGB(16, 235, 155)
mstroke.Thickness = 1.25
mstroke.Transparency = 0.18

-- Specular glass rim highlight at the very top edge
local topGlow = Instance.new("Frame")
topGlow.Size = UDim2.new(1, -36, 0, 1)
topGlow.Position = UDim2.fromOffset(18, 0)
topGlow.BackgroundColor3 = Color3.fromRGB(255, 255, 255)
topGlow.BackgroundTransparency = 0.68
topGlow.BorderSizePixel = 0
topGlow.ZIndex = 7
topGlow.Parent = main
local tgGrad = Instance.new("UIGradient", topGlow)
tgGrad.Transparency = NumberSequence.new({
	NumberSequenceKeypoint.new(0, 1),
	NumberSequenceKeypoint.new(0.22, 0.25),
	NumberSequenceKeypoint.new(0.5, 0),
	NumberSequenceKeypoint.new(0.78, 0.25),
	NumberSequenceKeypoint.new(1, 1),
})

-- Top-Center Dynamic Capsule Header
local header = Instance.new("Frame")
header.Size = UDim2.new(1, 0, 0, currentBarH())
header.BackgroundTransparency = 1
header.Active = true
header.ZIndex = 3
header.Parent = main

local thumbWrap = Instance.new("Frame")
thumbWrap.Size = UDim2.fromOffset(36, 36)
thumbWrap.Position = UDim2.fromOffset(8, 8)
thumbWrap.BackgroundColor3 = Color3.fromRGB(17, 24, 36)
thumbWrap.BorderSizePixel = 0
thumbWrap.ZIndex = 4
thumbWrap.Parent = header
Instance.new("UICorner", thumbWrap).CornerRadius = UDim.new(1, 0)
local thumbStroke = Instance.new("UIStroke", thumbWrap)
thumbStroke.Color = Color3.fromRGB(16, 235, 155)
thumbStroke.Thickness = 1.2
thumbStroke.Transparency = 0.28

local thumbFallback = Instance.new("TextLabel")
thumbFallback.Size = UDim2.fromScale(1, 1)
thumbFallback.BackgroundTransparency = 1
thumbFallback.Font = Enum.Font.GothamBold
thumbFallback.TextSize = 11
thumbFallback.TextColor3 = Color3.fromRGB(16, 245, 160)
thumbFallback.Text = "2K"
thumbFallback.ZIndex = 4
thumbFallback.Parent = thumbWrap

local locImg = Instance.new("ImageLabel")
locImg.Size = UDim2.fromScale(1, 1)
locImg.BackgroundTransparency = 1
locImg.BorderSizePixel = 0
locImg.ScaleType = Enum.ScaleType.Crop
locImg.Image = ""
locImg.ZIndex = 5
locImg.Parent = thumbWrap
Instance.new("UICorner", locImg).CornerRadius = UDim.new(1, 0)

local liveDot = Instance.new("Frame")
liveDot.Size = UDim2.fromOffset(6, 6)
liveDot.Position = UDim2.fromOffset(52, 13)
liveDot.BackgroundColor3 = Color3.fromRGB(16, 245, 160)
liveDot.BorderSizePixel = 0
liveDot.ZIndex = 4
liveDot.Parent = header
Instance.new("UICorner", liveDot).CornerRadius = UDim.new(1, 0)

local locTitle = Instance.new("TextLabel")
locTitle.Size = UDim2.new(1, -216, 0, 19)
locTitle.Position = UDim2.fromOffset(62, 7)
locTitle.BackgroundTransparency = 1
locTitle.Font = Enum.Font.GothamBold
locTitle.TextSize = 12
locTitle.TextXAlignment = Enum.TextXAlignment.Left
locTitle.TextColor3 = Color3.fromRGB(246, 250, 255)
locTitle.Text = "กำลังเชื่อมต่อ..."
locTitle.TextTruncate = Enum.TextTruncate.AtEnd
locTitle.ZIndex = 4
locTitle.Parent = header

local waveBadge = Instance.new("Frame")
waveBadge.AnchorPoint = Vector2.new(1, 0)
waveBadge.Position = UDim2.new(1, -94, 0, 8)
waveBadge.Size = UDim2.fromOffset(52, 16)
waveBadge.BackgroundColor3 = Color3.fromRGB(14, 52, 42)
waveBadge.BorderSizePixel = 0
waveBadge.ZIndex = 4
waveBadge.Parent = header
Instance.new("UICorner", waveBadge).CornerRadius = UDim.new(1, 0)
local waveStroke = Instance.new("UIStroke", waveBadge)
waveStroke.Color = Color3.fromRGB(16, 245, 160)
waveStroke.Thickness = 1
waveStroke.Transparency = 0.4

local waveTxt = Instance.new("TextLabel")
waveTxt.Size = UDim2.fromScale(1, 1)
waveTxt.BackgroundTransparency = 1
waveTxt.Font = Enum.Font.GothamBold
waveTxt.TextSize = 9
waveTxt.TextColor3 = Color3.fromRGB(16, 245, 160)
waveTxt.Text = "LIVE"
waveTxt.TextTruncate = Enum.TextTruncate.AtEnd
waveTxt.ZIndex = 5
waveTxt.Parent = waveBadge

local hudLiveSub = Instance.new("TextLabel")
hudLiveSub.Size = UDim2.new(1, -148, 0, 17)
hudLiveSub.Position = UDim2.fromOffset(52, 28)
hudLiveSub.BackgroundTransparency = 1
hudLiveSub.RichText = true
hudLiveSub.Font = Enum.Font.GothamMedium
hudLiveSub.TextSize = 10
hudLiveSub.TextXAlignment = Enum.TextXAlignment.Left
hudLiveSub.TextColor3 = Color3.fromRGB(190, 205, 224)
hudLiveSub.TextTruncate = Enum.TextTruncate.AtEnd
hudLiveSub.Text = "กำลังอ่านข้อมูล..."
hudLiveSub.ZIndex = 4
hudLiveSub.Parent = header

local function pillIconBtn(label, xo, yo, px, bgCol, txtCol, strokeCol, cb)
	local b = Instance.new("TextButton")
	b.Size = UDim2.fromOffset(px, px)
	b.Position = UDim2.new(1, xo, 0, yo)
	b.BackgroundColor3 = bgCol
	b.BackgroundTransparency = 0.15
	b.Text = label
	b.TextSize = px <= 24 and 11 or 12
	b.Font = Enum.Font.GothamBold
	b.TextColor3 = txtCol
	b.AutoButtonColor = true
	b.BorderSizePixel = 0
	b.ZIndex = 6
	b.Parent = header
	Instance.new("UICorner", b).CornerRadius = UDim.new(1, 0)
	local bs = Instance.new("UIStroke", b)
	bs.Color = strokeCol
	bs.Thickness = 1
	bs.Transparency = 0.35
	b.MouseButton1Click:Connect(cb)
	return b
end

local syncBtn = pillIconBtn("↻", -88, 13, 26, Color3.fromRGB(16, 48, 38), Color3.fromRGB(16, 245, 160), Color3.fromRGB(22, 168, 114), function()
	Hub.HttpBlocked = false
	Hub.FailNotified = false
	Hub.SyncStatus = "กำลังซิงค์..."
	pcall(Hub.UpdateLocation)
	pcall(Hub.UpdateHud)
	Hub.SyncToWeb(true, "manual")
end)

Hub.LocImg = locImg
Hub.LocTitle = locTitle

local expBtn, closeBtn, drawer, footer, locSub, content, tabBtns, picBtn, ntBtn
local applyHeaderMode

drawer = Instance.new("Frame")
drawer.Size = UDim2.new(1, 0, 1, -FULL_COLLAPSED_H)
drawer.Position = UDim2.fromOffset(0, FULL_COLLAPSED_H)
drawer.BackgroundTransparency = 1
drawer.Visible = false
drawer.ZIndex = 3
drawer.Parent = main

local divider = Instance.new("Frame")
divider.Size = UDim2.new(1, -16, 0, 1)
divider.Position = UDim2.fromOffset(8, 0)
divider.BackgroundColor3 = Color3.fromRGB(32, 42, 58)
divider.BorderSizePixel = 0
divider.Parent = drawer

local locCard = Instance.new("Frame")
locCard.Size = UDim2.new(1, -16, 0, 42)
locCard.Position = UDim2.fromOffset(8, 6)
locCard.BackgroundColor3 = Color3.fromRGB(15, 21, 31)
locCard.BorderSizePixel = 0
locCard.Parent = drawer
Instance.new("UICorner", locCard).CornerRadius = UDim.new(0, 10)
local locCardStroke = Instance.new("UIStroke", locCard)
locCardStroke.Color = Color3.fromRGB(32, 44, 62)
locCardStroke.Thickness = 1

locSub = Instance.new("TextLabel")
locSub.Size = UDim2.new(1, -18, 1, -6)
locSub.Position = UDim2.fromOffset(9, 3)
locSub.BackgroundTransparency = 1
locSub.Font = Enum.Font.Gotham
locSub.TextSize = 10
locSub.TextWrapped = true
locSub.TextXAlignment = Enum.TextXAlignment.Left
locSub.TextColor3 = Color3.fromRGB(178, 194, 214)
locSub.Text = "กำลังตรวจด่าน..."
locSub.Parent = locCard
Hub.LocSub = locSub

-- Segmented Pill Tabs
local tabTrack = Instance.new("Frame")
tabTrack.Size = UDim2.new(1, -16, 0, 30)
tabTrack.Position = UDim2.fromOffset(8, 54)
tabTrack.BackgroundColor3 = Color3.fromRGB(14, 19, 28)
tabTrack.BorderSizePixel = 0
tabTrack.Parent = drawer
Instance.new("UICorner", tabTrack).CornerRadius = UDim.new(0, 10)
local ttStroke = Instance.new("UIStroke", tabTrack)
ttStroke.Color = Color3.fromRGB(30, 40, 56)
ttStroke.Thickness = 1
local tpad = Instance.new("UIPadding", tabTrack)
tpad.PaddingTop = UDim.new(0, 3); tpad.PaddingBottom = UDim.new(0, 3)
tpad.PaddingLeft = UDim.new(0, 3); tpad.PaddingRight = UDim.new(0, 3)
local tbl = Instance.new("UIListLayout", tabTrack)
tbl.FillDirection = Enum.FillDirection.Horizontal
tbl.Padding = UDim.new(0, 4)

tabBtns = {}
for _, def in ipairs({ { "level", "ด่านสด" }, { "reward", "จบด่าน" }, { "team", "ทีม 6" }, { "bag", "กระเป๋า" } }) do
	local b = Instance.new("TextButton")
	b.Size = UDim2.new(0.25, -3, 1, 0)
	b.BackgroundColor3 = Color3.fromRGB(22, 29, 42)
	b.Text = def[2]
	b.TextColor3 = Color3.fromRGB(185, 198, 216)
	b.Font = Enum.Font.GothamBold
	b.TextSize = 11
	b.BorderSizePixel = 0
	b.Parent = tabTrack
	Instance.new("UICorner", b).CornerRadius = UDim.new(0, 7)
	b.MouseButton1Click:Connect(function() Hub.Tab = def[1]; pcall(Hub.Render) end)
	tabBtns[def[1]] = b
end

content = Instance.new("ScrollingFrame")
content.Size = UDim2.new(1, -16, 1, -180)
content.Position = UDim2.fromOffset(8, 90)
content.BackgroundColor3 = Color3.fromRGB(13, 18, 26)
content.BorderSizePixel = 0
content.ScrollBarThickness = 4
content.ScrollBarImageColor3 = Color3.fromRGB(52, 68, 94)
content.CanvasSize = UDim2.new()
content.AutomaticCanvasSize = Enum.AutomaticSize.Y
content.Parent = drawer
Instance.new("UICorner", content).CornerRadius = UDim.new(0, 10)
local cStroke = Instance.new("UIStroke", content)
cStroke.Color = Color3.fromRGB(28, 38, 52)
cStroke.Thickness = 1
local cl = Instance.new("UIListLayout", content)
cl.Padding = UDim.new(0, 5)
cl.SortOrder = Enum.SortOrder.LayoutOrder
local cpad = Instance.new("UIPadding", content)
cpad.PaddingTop = UDim.new(0, 6); cpad.PaddingLeft = UDim.new(0, 6)
cpad.PaddingRight = UDim.new(0, 6); cpad.PaddingBottom = UDim.new(0, 6)

-- Action Buttons
local actRow = Instance.new("Frame")
actRow.Size = UDim2.new(1, -16, 0, 52)
actRow.Position = UDim2.new(0, 8, 1, -84)
actRow.BackgroundTransparency = 1
actRow.Parent = drawer
local arl = Instance.new("UIListLayout", actRow)
arl.FillDirection = Enum.FillDirection.Horizontal
arl.Padding = UDim.new(0, 4)
arl.Wraps = true

local function act(label, w, col, cb)
	local b = Instance.new("TextButton")
	b.Size = UDim2.fromOffset(w or 68, 24)
	b.BackgroundColor3 = col or Color3.fromRGB(30, 38, 52)
	b.Text = label
	b.TextColor3 = Color3.fromRGB(235, 242, 250)
	b.Font = Enum.Font.GothamBold
	b.TextSize = 10
	b.BorderSizePixel = 0
	b.Parent = actRow
	Instance.new("UICorner", b).CornerRadius = UDim.new(0, 7)
	b.MouseButton1Click:Connect(cb)
	return b
end

act("ซิงค์ทันที", 66, Color3.fromRGB(16, 152, 100), function()
	Hub.HttpBlocked = false
	Hub.FailNotified = false
	Hub.SyncStatus = "กำลังซิงค์..."
	pcall(Hub.UpdateLocation)
	pcall(Hub.UpdateHud)
	Hub.SyncToWeb(true, "manual")
end)
act("สแกนรูป", 62, Color3.fromRGB(22, 118, 148), function()
	Hub.ScanAndUploadGameAssets(true)
end)
act("คัดลอกเว็บ", 72, Color3.fromRGB(36, 98, 168), function()
	Hub.CopyForWeb()
end)
act("รีเฟรช", 56, Color3.fromRGB(40, 48, 66), function()
	pcall(Hub.UpdateLocation)
	Hub.InvalidatePics()
	Hub.Team = Hub.ReadTeam()
	pcall(Hub.ReadBag)
	pcall(Hub.UpdateHud)
	pcall(Hub.Render)
	pcall(function()
		Hub.Toast("info", "รีเฟรชข้อมูลแล้ว", tostring(Hub.Stage.name) .. " • ทีม " .. tostring(#Hub.TeamList) .. "/6", Color3.fromRGB(96, 180, 255), Hub.Stage.mapImg)
	end)
end)
picBtn = act("รูป: ภาพนิ่ง", 80, Color3.fromRGB(40, 48, 66), function()
	Hub.Flags.Pic = (Hub.Flags.Pic == "photo") and "card" or "photo"
	picBtn.Text = "รูป: " .. (Hub.Flags.Pic == "photo" and "ภาพนิ่ง" or "การ์ด 2D")
	Hub.InvalidatePics()
	Hub.PicMode = Hub.Flags.Pic
	Hub.Tab = "team"
	pcall(Hub.Render)
end)
ntBtn = act("แจ้งเตือน: เปิด", 84, Color3.fromRGB(40, 48, 66), function()
	Hub.Flags.Notify = not Hub.Flags.Notify
	ntBtn.Text = "แจ้งเตือน: " .. (Hub.Flags.Notify and "เปิด" or "ปิด")
end)
act("ล้างประวัติ", 68, Color3.fromRGB(108, 42, 52), function()
	Hub.Rewards = {}
	Hub.Totals = {}
	Hub.PendingDrops = {}
	Hub.Raw = {}
	Hub.LastFinishRunId = nil
	Hub.LastFinishAt = 0
	Hub.LastFinishMeta = nil
	pcall(Hub.Render)
end)
act("ปิดสคริปต์", 64, Color3.fromRGB(78, 28, 36), function()
	Hub.Stop()
end)

footer = Instance.new("TextLabel")
footer.Size = UDim2.new(1, -16, 0, 24)
footer.Position = UDim2.new(0, 8, 1, -28)
footer.BackgroundColor3 = Color3.fromRGB(14, 19, 28)
footer.BorderSizePixel = 0
footer.Font = Enum.Font.GothamMedium
footer.TextSize = 10
footer.TextTruncate = Enum.TextTruncate.AtEnd
footer.TextColor3 = Color3.fromRGB(172, 188, 208)
footer.Text = "v" .. SCRIPT_VERSION .. " • กำลังโหลด..."
footer.Parent = drawer
Instance.new("UICorner", footer).CornerRadius = UDim.new(0, 8)
local fStroke = Instance.new("UIStroke", footer)
fStroke.Color = Color3.fromRGB(28, 38, 52)
fStroke.Thickness = 1

applyHeaderMode = function(isMini)
	header.Size = UDim2.new(1, 0, 0, isMini and MINI_H or FULL_COLLAPSED_H)
	thumbWrap.Size = isMini and UDim2.fromOffset(30, 30) or UDim2.fromOffset(36, 36)
	thumbWrap.Position = isMini and UDim2.fromOffset(7, 7) or UDim2.fromOffset(8, 8)
	liveDot.Position = isMini and UDim2.fromOffset(44, 10) or UDim2.fromOffset(52, 13)
	locTitle.Size = isMini and UDim2.new(1, -150, 0, 17) or UDim2.new(1, -216, 0, 19)
	locTitle.Position = isMini and UDim2.fromOffset(54, 4) or UDim2.fromOffset(62, 7)
	locTitle.TextSize = isMini and 11 or 12
	waveBadge.Position = isMini and UDim2.new(1, -38, 0, 5) or UDim2.new(1, -94, 0, 8)
	hudLiveSub.Size = isMini and UDim2.new(1, -82, 0, 16) or UDim2.new(1, -148, 0, 17)
	hudLiveSub.Position = isMini and UDim2.fromOffset(44, 22) or UDim2.fromOffset(52, 28)
	syncBtn.Size = isMini and UDim2.fromOffset(24, 24) or UDim2.fromOffset(26, 26)
	syncBtn.Position = isMini and UDim2.new(1, -32, 0, 10) or UDim2.new(1, -88, 0, 13)
	if expBtn then expBtn.Visible = not isMini end
	if closeBtn then closeBtn.Visible = not isMini end
end

function Hub.SetMiniMode(isMini)
	if not Hub.Running then return end
	Hub.MiniOnly = isMini == true
	if Hub.MiniOnly then Hub.HudExpanded = false end
	if expBtn then expBtn.Text = Hub.HudExpanded and "▴" or "▾" end
	applyHeaderMode(Hub.MiniOnly)
	if Hub.MiniOnly then
		drawer.Visible = false
	end
	local targetW = getHudWidth()
	local targetH = Hub.MiniOnly and MINI_H or (Hub.HudExpanded and (FULL_COLLAPSED_H + getDrawerHeight()) or FULL_COLLAPSED_H)
	mainCorner.CornerRadius = UDim.new(0, (Hub.MiniOnly or not Hub.HudExpanded) and 22 or 16)
	pcall(function()
		TweenService:Create(main, TweenInfo.new(0.24, Enum.EasingStyle.Quart, Enum.EasingDirection.Out), {
			Size = UDim2.fromOffset(targetW, targetH),
		}):Play()
	end)
	pcall(Hub.UpdateToastAnchor)
end

function Hub.ToggleDrawer(forceState)
	if not Hub.Running then return end
	if Hub.MiniOnly then
		Hub.SetMiniMode(false)
		return
	end
	if type(forceState) == "boolean" then
		Hub.HudExpanded = forceState
	else
		Hub.HudExpanded = not Hub.HudExpanded
	end
	if expBtn then expBtn.Text = Hub.HudExpanded and "▴" or "▾" end
	local targetW = getHudWidth()
	local targetH = Hub.HudExpanded and (FULL_COLLAPSED_H + getDrawerHeight()) or FULL_COLLAPSED_H
	mainCorner.CornerRadius = UDim.new(0, Hub.HudExpanded and 16 or 22)
	if Hub.HudExpanded then
		drawer.Visible = true
		pcall(Hub.Render)
	end
	pcall(function()
		local tw = TweenService:Create(main, TweenInfo.new(0.24, Enum.EasingStyle.Quart, Enum.EasingDirection.Out), {
			Size = UDim2.fromOffset(targetW, targetH),
		})
		tw:Play()
		if not Hub.HudExpanded then
			task.delay(0.25, function()
				if Hub.Running and not Hub.HudExpanded then drawer.Visible = false end
			end)
		end
	end)
	pcall(Hub.UpdateToastAnchor)
end

expBtn = pillIconBtn("▾", -59, 13, 26, Color3.fromRGB(24, 32, 46), Color3.fromRGB(226, 232, 240), Color3.fromRGB(54, 68, 92), function()
	Hub.ToggleDrawer()
end)
closeBtn = pillIconBtn("✕", -30, 13, 26, Color3.fromRGB(48, 22, 29), Color3.fromRGB(251, 113, 133), Color3.fromRGB(145, 48, 66), function()
	Hub.SetMiniMode(true)
end)

-- Smooth Drag (mouse + touch) + Tap action on capsule
do
	local dragging, moved, sp, si = false, false, nil, nil
	conn(header.InputBegan:Connect(function(i)
		if i.UserInputType == Enum.UserInputType.MouseButton1 or i.UserInputType == Enum.UserInputType.Touch then
			local rightPad = Hub.MiniOnly and 36 or 94
			local btnCutoff = main.AbsolutePosition.X + main.AbsoluteSize.X - rightPad
			if i.Position.X >= btnCutoff then return end
			dragging = true; moved = false; sp = i.Position; si = main.Position
		end
	end))
	conn(UIS.InputChanged:Connect(function(i)
		if dragging and (i.UserInputType == Enum.UserInputType.MouseMovement or i.UserInputType == Enum.UserInputType.Touch) then
			local d = i.Position - sp
			if d.Magnitude > 6 then
				moved = true
				Hub.HudDragged = true
				main.Position = UDim2.new(si.X.Scale, si.X.Offset + d.X, si.Y.Scale, si.Y.Offset + d.Y)
				pcall(Hub.UpdateToastAnchor)
			end
		end
	end))
	conn(UIS.InputEnded:Connect(function(i)
		if dragging and (i.UserInputType == Enum.UserInputType.MouseButton1 or i.UserInputType == Enum.UserInputType.Touch) then
			dragging = false
			if not moved then
				if Hub.MiniOnly then
					Hub.SetMiniMode(false)
				else
					Hub.ToggleDrawer()
				end
			end
		end
	end))
end

local function bindViewportResize()
	local cam = workspace.CurrentCamera
	if not cam then return end
	conn(cam:GetPropertyChangedSignal("ViewportSize"):Connect(function()
		if not Hub.Running then return end
		local targetW = getHudWidth()
		local targetH = Hub.MiniOnly and MINI_H or (Hub.HudExpanded and (FULL_COLLAPSED_H + getDrawerHeight()) or FULL_COLLAPSED_H)
		main.Size = UDim2.fromOffset(targetW, targetH)
		if not Hub.HudDragged then
			main.Position = UDim2.new(0.5, 0, 0, getTopOffsetY())
		end
		pcall(Hub.UpdateToastAnchor)
	end))
end
bindViewportResize()
conn(workspace:GetPropertyChangedSignal("CurrentCamera"):Connect(bindViewportResize))

function Hub.UpdateHud()
	if not Hub.Running or not main or not main.Parent then return end
	local st = Hub.Stage or { inLobby = true, name = "ล็อบบี้", wave = 0 }
	local stats = Hub.CurrentStats or {}
	local stateCol, stateHex, badgeText, badgeBg
	if Hub.Disconnected then
		stateCol = Color3.fromRGB(251, 113, 133); stateHex = "#FB7185"; badgeText = "OFFLINE"; badgeBg = Color3.fromRGB(56, 22, 30)
	elseif Hub.HttpBlocked then
		stateCol = Color3.fromRGB(251, 146, 60); stateHex = "#FB923C"; badgeText = "LOCKED"; badgeBg = Color3.fromRGB(56, 34, 18)
	elseif Hub.SyncInFlight then
		stateCol = Color3.fromRGB(250, 204, 21); stateHex = "#FACC15"; badgeText = "SYNC"; badgeBg = Color3.fromRGB(52, 44, 16)
	elseif st.inLobby then
		stateCol = Color3.fromRGB(96, 180, 255); stateHex = "#60B4FF"; badgeText = "LOBBY"; badgeBg = Color3.fromRGB(16, 38, 64)
	else
		stateCol = Color3.fromRGB(16, 245, 160); stateHex = "#10F5A0"
		local wv = tonumber(st.wave) or 0
		badgeText = st.isLastWave and ("W." .. tostring(wv) .. " MAX") or ("W." .. tostring(wv))
		badgeBg = Color3.fromRGB(14, 52, 42)
	end

	mstroke.Color = stateCol
	thumbStroke.Color = stateCol
	liveDot.BackgroundColor3 = stateCol
	liveDot.BackgroundTransparency = (math.floor(os.clock() * 2) % 2 == 0) and 0 or 0.45
	waveBadge.BackgroundColor3 = badgeBg
	waveStroke.Color = stateCol
	waveTxt.TextColor3 = stateCol
	waveTxt.Text = badgeText

	if st.inLobby then
		locTitle.Text = "ล็อบบี้ • พร้อมซิงค์"
		locImg.Image = st.mapImg or ""
		thumbFallback.Text = "2K"
	else
		locTitle.Text = tostring(st.name or "กำลังเล่นในด่าน")
		locImg.Image = st.mapImg or ""
		thumbFallback.Text = string.upper(string.sub(tostring(st.name or "A"), 1, 2))
	end

	local gems = shortNum(stats.gem_amount or 0)
	local gold = shortNum(stats.gold_amount or 0)
	local pearls = safeNum(stats.summer_pearls or stats.resource or 0)
	local candies = safeNum(stats.halloween_candies or (stats._res and stats._res.HalloweenCandies) or 0)
	local teamN = #(Hub.TeamList or {})
	local resPart = pearls > 0 and ("  <font color=\\"#F472B6\\">✦ " .. shortNum(pearls) .. "</font>") or ""
	local candyPart = candies > 0 and ("  <font color=\\"#FB923C\\">🎃 " .. shortNum(candies) .. "</font>") or ""
	local rightPart
	if Hub.Disconnected then
		rightPart = "<font color=\\"#FB7185\\">หลุดเกม</font>"
	elseif Hub.SyncInFlight then
		rightPart = "<font color=\\"#FACC15\\">กำลังส่ง</font>"
	elseif Hub.FailStreak and Hub.FailStreak > 0 and not Hub.SyncOk then
		rightPart = "<font color=\\"#FB923C\\">ลองใหม่</font>"
	else
		rightPart = "<font color=\\"" .. stateHex .. "\\">" .. clock() .. "</font>"
	end
	hudLiveSub.Text = string.format(
		"<font color=\\"#67E8F9\\">◆ %s</font>  <font color=\\"#FCD34D\\">● %s</font>%s%s  <font color=\\"#CBD5E1\\">ทีม %d/6</font>  <font color=\\"#64748B\\">•</font>  %s",
		gems, gold, candyPart, resPart, teamN, rightPart
	)
	if footer then
		local assetSuffix = (Hub.AssetStatus and Hub.AssetStatus ~= "") and (" • " .. tostring(Hub.AssetStatus)) or ""
		footer.Text = string.format("Lv.%s • 🎃 %s • v%s • %s%s",
			tostring(Hub.PlayerLevel or "?"),
			shortNum(candies),
			SCRIPT_VERSION,
			tostring(Hub.SyncStatus or "..."),
			assetSuffix)
	end
end
`
    : `
------------------------------------------------------------------
-- 6) HEADLESS MODE (ปิด GUI ถาวร — แสดงเฉพาะ Toast ชั่วคราวกลางจอบนสุด)
------------------------------------------------------------------
Hub.HasFullGui = false
Hub.ShowGui = false
Hub.MiniOnly = false
Hub.HudExpanded = false
Hub.HudDragged = false
function Hub.SetMiniMode() end
function Hub.ToggleDrawer() end
function Hub.InvalidatePics() end
function Hub.Render() end
function Hub.UpdateHud() end

local function bindToastViewport()
	local cam = workspace.CurrentCamera
	if not cam then return end
	conn(cam:GetPropertyChangedSignal("ViewportSize"):Connect(function()
		if not Hub.Running then return end
		pcall(Hub.UpdateToastAnchor)
	end))
end
bindToastViewport()
conn(workspace:GetPropertyChangedSignal("CurrentCamera"):Connect(bindToastViewport))
`;

  const fullGuiHelpers = showInGameGui
    ? `

------------------------------------------------------------------
-- THUMBS & TEAM PORTRAITS (ภาพนิ่งแคช / การ์ด 2D)
------------------------------------------------------------------
function Hub.InvalidatePics()
	for _, w in pairs(Hub.Portraits) do pcall(function() w:Destroy() end) end
	Hub.Portraits = {}
	Hub.PicMode = nil
end

local function makeModelThumb(parent, src, px, xo, yo)
	local vf = Instance.new("ViewportFrame")
	vf.Size = UDim2.fromOffset(px, px)
	vf.Position = UDim2.fromOffset(xo, yo)
	vf.BackgroundColor3 = Color3.fromRGB(24, 30, 44)
	vf.BorderSizePixel = 0
	vf.Ambient = Color3.fromRGB(190, 190, 205)
	vf.LightColor = Color3.fromRGB(255, 255, 255)
	vf.Parent = parent
	Instance.new("UICorner", vf).CornerRadius = UDim.new(0, 7)
	local ok, clone = pcall(function() return src:Clone() end)
	if not ok or not clone then return vf end
	local wm = Instance.new("WorldModel"); wm.Parent = vf
	clone.Parent = wm
	local center, size
	if clone:IsA("Model") then
		local okc, c, s = pcall(function() return clone:GetBoundingBox() end)
		if okc and c then center, size = c, s end
	else
		center, size = clone.CFrame, clone.Size
	end
	if not center then return vf end
	local md = math.max(size.X, size.Y, size.Z, 0.2)
	local dir = Vector3.new(0.55, 0.35, 0.76).Unit
	local cam = Instance.new("Camera")
	cam.FieldOfView = 40
	cam.CFrame = CFrame.lookAt(center.Position + dir * (md * 2.0 + 0.4), center.Position)
	cam.Parent = vf
	vf.CurrentCamera = cam
	return vf
end

local function thumb(parent, px, xo, yo, img, model, col, letter)
	if img and img ~= "" then
		local i = Instance.new("ImageLabel")
		i.Size = UDim2.fromOffset(px, px)
		i.Position = UDim2.fromOffset(xo, yo)
		i.BackgroundColor3 = Color3.fromRGB(24, 30, 44)
		i.Image = img
		i.ScaleType = Enum.ScaleType.Fit
		i.BorderSizePixel = 0
		i.Parent = parent
		Instance.new("UICorner", i).CornerRadius = UDim.new(0, 7)
		return i
	end
	if model then return makeModelThumb(parent, model, px, xo, yo) end
	local f = Instance.new("Frame")
	f.Size = UDim2.fromOffset(px, px)
	f.Position = UDim2.fromOffset(xo, yo)
	f.BackgroundColor3 = col or Color3.fromRGB(28, 34, 48)
	f.BackgroundTransparency = 0.65
	f.BorderSizePixel = 0
	f.Parent = parent
	Instance.new("UICorner", f).CornerRadius = UDim.new(0, 7)
	local l = Instance.new("TextLabel")
	l.Size = UDim2.fromScale(1, 1)
	l.BackgroundTransparency = 1
	l.Font = Enum.Font.GothamBold
	l.TextSize = math.max(12, math.floor(px * 0.42))
	l.TextColor3 = col or Color3.fromRGB(205, 210, 224)
	l.Text = letter or "?"
	l.Parent = f
	return f
end

local function buildPic(u, px)
	local col = rcol(u.rarity)
	local wrap = Instance.new("Frame")
	wrap.Size = UDim2.fromOffset(px, px)
	wrap.BackgroundColor3 = Color3.fromRGB(22, 27, 38)
	wrap.BorderSizePixel = 0
	wrap.Parent = stash
	Instance.new("UICorner", wrap).CornerRadius = UDim.new(0, 8)
	local stroke = Instance.new("UIStroke", wrap)
	stroke.Color = col
	stroke.Thickness = u.shiny and 2 or 1

	local useModel = Hub.Flags.Pic == "photo" and Hub.Flags.Models and u.model ~= nil
	if not useModel then
		local g = Instance.new("Frame")
		g.Size = UDim2.new(1, -2, 1, -2)
		g.Position = UDim2.fromOffset(1, 1)
		g.BackgroundColor3 = col
		g.BackgroundTransparency = 0.6
		g.BorderSizePixel = 0
		g.Parent = wrap
		Instance.new("UICorner", g).CornerRadius = UDim.new(0, 7)
		local l = Instance.new("TextLabel")
		l.Size = UDim2.fromScale(1, 1)
		l.BackgroundTransparency = 1
		l.Font = Enum.Font.GothamBold
		l.TextSize = math.floor(px * 0.42)
		l.TextColor3 = Color3.fromRGB(255, 255, 255)
		l.Text = string.upper(string.sub(tostring(u.name), 1, 1))
		l.Parent = g
		Hub.Portraits[u.uuid or tostring(u.slot)] = wrap
		return wrap
	end

	local vf = Instance.new("ViewportFrame")
	vf.Size = UDim2.new(1, -2, 1, -2)
	vf.Position = UDim2.fromOffset(1, 1)
	vf.BackgroundColor3 = Color3.fromRGB(26, 32, 44)
	vf.BorderSizePixel = 0
	vf.Ambient = Color3.fromRGB(195, 195, 210)
	vf.LightColor = Color3.fromRGB(255, 255, 255)
	vf.LightDirection = Vector3.new(-0.5, -0.8, -0.6)
	vf.Parent = wrap
	Instance.new("UICorner", vf).CornerRadius = UDim.new(0, 7)

	local ok, clone = pcall(function() return u.model:Clone() end)
	if not ok or not clone then
		Hub.Portraits[u.uuid or tostring(u.slot)] = wrap
		return wrap
	end
	for _, d in ipairs(clone:GetDescendants()) do
		if d:IsA("Sound") or d:IsA("Script") or d:IsA("LocalScript") or d:IsA("ParticleEmitter")
			or d:IsA("Trail") or d:IsA("Beam") or d:IsA("BillboardGui") then
			pcall(function() d:Destroy() end)
		end
	end
	local wm = Instance.new("WorldModel"); wm.Parent = vf
	clone.Parent = wm

	local head = clone:FindFirstChild("Head", true)
	local target, dir, dist
	if head and head:IsA("BasePart") then
		local lv = head.CFrame.LookVector
		if lv.Magnitude < 0.05 then lv = Vector3.new(0, 0, -1) end
		local hs = math.max(head.Size.X, head.Size.Y, head.Size.Z, 0.5)
		target = head.Position + Vector3.new(0, -hs * 0.35, 0)
		dir = (lv.Unit * 0.94 + Vector3.new(0, 0.22, 0)).Unit
		dist = hs * 3.4
	else
		local okc, c, s = pcall(function() return clone:GetBoundingBox() end)
		if okc and c then
			target = c.Position
			dist = math.max(s.X, s.Y, s.Z) * 2.0
			dir = Vector3.new(0.55, 0.35, 0.76).Unit
		end
	end
	if target and dir and dist then
		local cam = Instance.new("Camera")
		cam.FieldOfView = 36
		cam.CFrame = CFrame.lookAt(target + dir * dist, target)
		cam.Parent = vf
		vf.CurrentCamera = cam
	end
	Hub.Portraits[u.uuid or tostring(u.slot)] = wrap
	return wrap
end

local function clearContent()
	for _, w in pairs(Hub.Portraits) do
		if w and w.Parent ~= stash then pcall(function() w.Parent = stash end) end
	end
	for _, c in ipairs(content:GetChildren()) do
		if c:IsA("GuiObject") then c:Destroy() end
	end
end
local function addHeader(text, col)
	local l = Instance.new("TextLabel")
	l.Size = UDim2.new(1, 0, 0, 20)
	l.BackgroundTransparency = 1
	l.Font = Enum.Font.GothamBold
	l.TextSize = 11
	l.TextXAlignment = Enum.TextXAlignment.Left
	l.TextColor3 = col or Color3.fromRGB(140, 158, 184)
	l.Text = "  " .. text
	l.Parent = content
	return l
end
local function addNote(text)
	local l = Instance.new("TextLabel")
	l.Size = UDim2.new(1, 0, 0, 38)
	l.BackgroundTransparency = 1
	l.Font = Enum.Font.Gotham
	l.TextSize = 11
	l.TextWrapped = true
	l.TextXAlignment = Enum.TextXAlignment.Left
	l.TextColor3 = Color3.fromRGB(165, 178, 198)
	l.Text = "  " .. text
	l.Parent = content
	return l
end
local function addBox(h, accentCol)
	local r = Instance.new("Frame")
	r.Size = UDim2.new(1, 0, 0, h or 42)
	r.BackgroundColor3 = Color3.fromRGB(20, 26, 37)
	r.BorderSizePixel = 0
	r.Parent = content
	Instance.new("UICorner", r).CornerRadius = UDim.new(0, 9)
	local rs = Instance.new("UIStroke", r)
	rs.Color = accentCol or Color3.fromRGB(34, 45, 62)
	rs.Thickness = 1
	rs.Transparency = accentCol and 0.45 or 0.35
	return r
end
local function twoLine(parent, title, sub, col, xo, rightText)
	local t = Instance.new("TextLabel")
	t.Size = UDim2.new(1, -(xo + 60), 0, 18)
	t.Position = UDim2.fromOffset(xo, 4)
	t.BackgroundTransparency = 1
	t.Font = Enum.Font.GothamBold
	t.TextSize = 12
	t.TextXAlignment = Enum.TextXAlignment.Left
	t.TextColor3 = col
	t.TextTruncate = Enum.TextTruncate.AtEnd
	t.Text = tostring(title)
	t.Parent = parent
	local s = Instance.new("TextLabel")
	s.Size = UDim2.new(1, -(xo + 8), 0, 16)
	s.Position = UDim2.fromOffset(xo, 22)
	s.BackgroundTransparency = 1
	s.Font = Enum.Font.Gotham
	s.TextSize = 10
	s.TextXAlignment = Enum.TextXAlignment.Left
	s.TextColor3 = Color3.fromRGB(160, 174, 194)
	s.TextTruncate = Enum.TextTruncate.AtEnd
	s.Text = tostring(sub)
	s.Parent = parent
	if rightText then
		local r = Instance.new("TextLabel")
		r.Size = UDim2.fromOffset(54, 40)
		r.Position = UDim2.new(1, -58, 0, 0)
		r.BackgroundTransparency = 1
		r.Font = Enum.Font.GothamBold
		r.TextSize = 11
		r.TextXAlignment = Enum.TextXAlignment.Right
		r.TextColor3 = Color3.fromRGB(238, 244, 248)
		r.TextTruncate = Enum.TextTruncate.AtEnd
		r.Text = tostring(rightText)
		r.Parent = parent
	end
end

function Hub.Render()
	if not Hub.Running then return end
	pcall(Hub.UpdateHud)
	if not Hub.HudExpanded then return end
	clearContent()
	for k, b in pairs(tabBtns) do
		b.BackgroundColor3 = (k == Hub.Tab) and Color3.fromRGB(16, 195, 130) or Color3.fromRGB(22, 29, 42)
		b.TextColor3 = (k == Hub.Tab) and Color3.fromRGB(6, 20, 14) or Color3.fromRGB(185, 198, 216)
	end

	local st = Hub.Stage
	if Hub.Tab == "level" then
		if not st or st.inLobby then
			addHeader("สถานะปัจจุบัน: อยู่ในล็อบบี้", Color3.fromRGB(96, 180, 255))
			addNote("เมื่อเข้าด่านแล้วระบบจะอัปเดตชื่อด่าน โลก แผนที่ โหมด ความยาก บอส Wave และรูปด่านให้อัตโนมัติแบบเรียลไทม์")
		else
			addHeader("ด่านที่กำลังเล่น (อัปเดตสด)", Color3.fromRGB(16, 245, 160))
			local rows = {
				{ "ชื่อด่าน", tostring(st.name or "-") },
				{ "โลก / แผนที่", tostring(st.world or "-") .. " • " .. tostring(st.map or "-") },
				{ "โหมด / ความยาก", tostring(st.gamemode or "-") .. " • " .. tostring(st.difficulty or "-") },
				{ "สถานที่", tostring(st.locationName or "-") },
				{ "Boss", tostring(st.boss or "-") },
				{ "Wave", "รอบ " .. tostring(st.wave or 0) .. (st.isLastWave and " (สุดท้าย)" or "") },
				{ "ศัตรูเหลือ", tostring(st.enemiesLeft or "?") .. "  •  บอสเหลือ: " .. tostring(st.bossLeft or "?") },
			}
			for _, r in ipairs(rows) do
				local b = addBox(26)
				local k = Instance.new("TextLabel")
				k.Size = UDim2.new(0, 108, 1, 0); k.BackgroundTransparency = 1
				k.Font = Enum.Font.GothamBold; k.TextSize = 11
				k.TextXAlignment = Enum.TextXAlignment.Left
				k.TextColor3 = Color3.fromRGB(145, 162, 188)
				k.Text = "  " .. r[1]; k.Parent = b
				local v = Instance.new("TextLabel")
				v.Size = UDim2.new(1, -114, 1, 0); v.Position = UDim2.fromOffset(110, 0)
				v.BackgroundTransparency = 1; v.Font = Enum.Font.Gotham; v.TextSize = 11
				v.TextXAlignment = Enum.TextXAlignment.Left
				v.TextColor3 = Color3.fromRGB(238, 244, 250); v.TextTruncate = Enum.TextTruncate.AtEnd
				v.Text = r[2]; v.Parent = b
			end
		end

	elseif Hub.Tab == "reward" then
		local runSeen, runTotal = {}, 0
		for _, rw in ipairs(Hub.Rewards) do
			local rk = rw.runId and tostring(rw.runId) or tostring(rw.ts or rw.t)
			if not runSeen[rk] then runSeen[rk] = true; runTotal = runTotal + 1 end
		end
		addHeader("ประวัติของดรอปตอนจบด่าน (" .. runTotal .. " รอบ)", Color3.fromRGB(16, 245, 160))
		if #Hub.Rewards == 0 then
			addNote("เมื่อจบด่านแล้วระบบจะสรุป Gold/Gems/XP/Token + ไอเทม + ยูนิตพร้อมชื่อด่านและรูปส่งเข้าเว็บทีเดียวครับ")
		end
		local budget = 12
		local lastRunId, order = nil, 0
		for i = 1, math.min(#Hub.Rewards, 300) do
			local e = Hub.Rewards[i]
			if e.runId and e.runId ~= lastRunId then
				lastRunId = e.runId
				order = order + 1
				local hb = addBox(46, Color3.fromRGB(24, 140, 100))
				hb.LayoutOrder = order
				hb.BackgroundColor3 = Color3.fromRGB(16, 28, 36)
				thumb(hb, 36, 5, 5, e.stageImg, nil, Color3.fromRGB(16, 245, 160), "S")
				local subParts = { tostring(e.t) .. " น." }
				if e.stageDifficulty and e.stageDifficulty ~= "" then subParts[#subParts + 1] = tostring(e.stageDifficulty) end
				if e.stageWaves and e.stageWaves ~= "" then subParts[#subParts + 1] = tostring(e.stageWaves) end
				if e.stageTimer and e.stageTimer ~= "" then subParts[#subParts + 1] = tostring(e.stageTimer) end
				twoLine(hb, "จบด่าน: " .. tostring(e.stageName or "?"), table.concat(subParts, " • "), Color3.fromRGB(16, 245, 160), 48, nil)
			end
			order = order + 1
			local col = rcol(e.rarity)
			local r = addBox(42, col)
			r.LayoutOrder = order
			local src = (e.kind == "item") and itemModel(e.id) or nil
			if src and budget <= 0 then src = nil end
			if src then budget = budget - 1 end
			thumb(r, 32, 5, 5, e.img, src, col, string.sub(tostring(e.name), 1, 1))
			local dispName = e.tier and (tostring(e.name) .. " [" .. tostring(e.tier) .. "]") or tostring(e.name)
			twoLine(r, dispName, tostring(e.rarity) .. " • " .. tostring(e.stageName or "จบด่าน") .. " • " .. tostring(e.t), col, 44, "+" .. tostring(e.qty))
		end

	elseif Hub.Tab == "team" then
		if Hub.PicMode ~= Hub.Flags.Pic then Hub.InvalidatePics() end
		Hub.PicMode = Hub.Flags.Pic
		local list = Hub.TeamList or {}
		addHeader("ทีมที่ใส่ (" .. #list .. "/6) • " .. (Hub.Flags.Pic == "photo" and "ภาพนิ่ง" or "การ์ด 2D"))
		if #list == 0 then addNote("ไม่พบทีม — กด 'รีเฟรช' หรือเข้าหน้าหลักของเกมก่อน") end
		for i, u in ipairs(list) do
			local col = rcol(u.rarity)
			local r = addBox(60, col)
			r.LayoutOrder = i
			local key = u.uuid or tostring(u.slot)
			local pic = Hub.Portraits[key]
			if not pic or not pic.Parent then pic = buildPic(u, 50) end
			pic.Parent = r; pic.Position = UDim2.fromOffset(6, 5)
			local sub = tostring(u.rarity) .. " • ช่อง " .. tostring(u.slot) .. " • Lv." .. tostring(u.level or 1)
			if u.shiny then sub = sub .. " • Shiny" end
			if u.traits and #u.traits > 0 then sub = sub .. " • " .. table.concat(u.traits, ",") end
			twoLine(r, tostring(u.name), sub, col, 64, nil)
		end

	elseif Hub.Tab == "bag" then
		local list = Hub.Bag or {}
		addHeader("กระเป๋า (" .. #list .. " รายการ — แยก Portals / Charms + Tier)")
		if #list == 0 then addNote("กำลังอ่านกระเป๋า... หรือกดปุ่ม 'รีเฟรช'") end
		local budget = 20
		local lastCat, order = nil, 0
		for _, e in ipairs(list) do
			order = order + 1
			if e.group ~= lastCat then
				lastCat = e.group
				local hCol = (e.group == "Portals" and Color3.fromRGB(130, 220, 255))
					or (e.group == "Charms" and Color3.fromRGB(255, 195, 110))
					or Color3.fromRGB(160, 200, 255)
				local h = addHeader("▸ " .. tostring(e.group), hCol)
				h.LayoutOrder = order
				order = order + 1
			end
			local col = rcol(e.rarity)
			local r = addBox(42, col)
			r.LayoutOrder = order
			local src = nil
			if e.kind ~= "unit" then
				src = itemModel(e.id)
				if src and budget <= 0 then src = nil end
				if src then budget = budget - 1 end
			end
			thumb(r, 32, 5, 5, e.img, src, col, string.sub(tostring(e.name), 1, 1))
			local dispName = e.tier and (tostring(e.name) .. " [" .. tostring(e.tier) .. "]") or tostring(e.name)
			twoLine(r, dispName, tostring(e.rarity) .. " • " .. tostring(e.group), col, 44, "x" .. tostring(e.qty))
		end
	end
end
pcall(Hub.UpdateToastAnchor)
`
    : `
pcall(Hub.UpdateToastAnchor)
`;
  const combinedGuiSection = guiSection + fullGuiHelpers;

  return `-- ============================================================
-- 2K | Anime Adventures — Web Auto-Sync v${SCRIPT_VERSION} (Real-Event Engine v10)
-- อัปเดตเมื่อ: ${SCRIPT_UPDATED_AT}
-- รางวัลด่านอ่านจาก event จริง 100% (game_finished / show_unit_and_item_rewards / show_drop_message / show_drop_message_custom)
-- ============================================================
local WEB_URL = "${endpoint}"
local SYNC_KEY = "${syncKey}"
local AUTO_SYNC_SEC = ${intervalSec}
local SCRIPT_VERSION = "${SCRIPT_VERSION}"

local getEnv = (type(getgenv) == "function" and getgenv) or function() return _G end
local env = getEnv()
if env.TwoKReward then pcall(function() env.TwoKReward.Stop() end) end
if env.TwoK then pcall(function() env.TwoK.Stop() end) end

local Hub = {
	Running = true,
	Conns = {},
	Rewards = {},
	Totals = {},
	PendingDrops = {},
	Raw = {},
	Tab = "level",
	Team = {},
	TeamList = {},
	Bag = {},
	Flags = { Notify = true, WebSync = true, Models = true, Pic = "photo" },
	Portraits = {},
	PicMode = nil,
	Stage = { inLobby = true, name = "ล็อบบี้", wave = 0 },
	LastValidStage = nil,
	LastSyncedStageSig = nil,
	LastStageSyncTry = 0,
	LastLocationAt = 0,
	CurrentStats = {},
	LastFinish = nil,
	LastFinishAt = 0,
	LastFinishRunId = nil,
	LastFinishMeta = nil,
	RunSeq = 0,
	PlayerLevel = nil,
	LastSync = 0,
	SyncInFlight = false,
	SyncStartedAt = 0,
	SyncCount = 0,
	FailStreak = 0,
	FailNotified = false,
	UpdateNotified = false,
	LatestVersion = SCRIPT_VERSION,
	SyncStatus = "v" .. SCRIPT_VERSION .. " • กำลังเชื่อมต่อ...",
	SyncOk = false,
	HttpBlocked = false,
	Disconnected = false,
	DisconnectInfo = nil,
	DisconnectSentKey = nil,
	PendingDisconnectKey = nil,
	PendingDisconnectToken = 0,
	ClearPromptStreak = 0,
	Teleporting = false,
	TeleportStartedAt = 0,
	TeleportGraceUntil = 0,
	UnsentRewards = false,
	PendingQueueSeq = 0,
	HookedEvents = {},
	Profile = nil,
	CurrencyIcons = {
		gold = "rbxassetid://100751534594369",
		gems = "rbxassetid://71405874061254",
		summerPearls = nil,
		halloweenCandies = nil,
		traitReroll = nil,
	},
	UploadedAssets = {},
	UploadTried = {},
	AssetStatus = "",
	AssetUploadCount = 0,
	AssetScanBusy = false,
}
env.TwoKReward = Hub

local Players = game:GetService("Players")
local RS = game:GetService("ReplicatedStorage")
local UIS = game:GetService("UserInputService")
local HttpService = game:GetService("HttpService")
local TweenService = game:GetService("TweenService")
local AssetService = game:GetService("AssetService")
local ContentProvider = game:GetService("ContentProvider")
local GuiService = game:GetService("GuiService")
local TeleportService = nil
pcall(function() TeleportService = game:GetService("TeleportService") end)
local CoreGui = nil
pcall(function() CoreGui = game:GetService("CoreGui") end)
local LP = Players.LocalPlayer
local PG = LP:WaitForChild("PlayerGui")

local function conn(c) Hub.Conns[#Hub.Conns + 1] = c; return c end
local function clock()
	local ok, t = pcall(os.date, "!%H:%M:%S", os.time() + 7 * 3600)
	if ok and t then return t end
	return "--:--:--"
end
local function safeNum(v) return tonumber(v) or 0 end
local function parseQty(v)
	if type(v) == "number" then return math.floor(v) end
	if type(v) ~= "string" then return 0 end
	local clean = v:gsub(",", ""):match("(%d+)")
	return tonumber(clean) or 0
end
local function extractAssetId(raw)
	if type(raw) ~= "string" and type(raw) ~= "number" then return nil end
	return tostring(raw):match("(%d%d%d%d+)")
end

local function idx(root, path)
	if not root then return nil end
	local cur = root
	for part in string.gmatch(path, "[^%.]+") do
		if not cur then return nil end
		cur = cur:FindFirstChild(part)
	end
	return cur
end
local function txt(root, path)
	local i = idx(root, path)
	if i and (i:IsA("TextLabel") or i:IsA("TextButton")) then return i.Text end
	return nil
end
local function imgOf(root, path)
	local i = idx(root, path)
	if i and (i:IsA("ImageLabel") or i:IsA("ImageButton")) and i.Image ~= "" then return i.Image end
	return nil
end
local function isGuiVisible(inst, stopAt)
	if not inst then return false end
	local cur = inst
	while cur and cur ~= stopAt do
		if cur:IsA("GuiObject") and cur.Visible == false then return false end
		cur = cur.Parent
	end
	return true
end

local httpRequest =
	(type(request) == "function" and request)
	or (type(http_request) == "function" and http_request)
	or (type(syn) == "table" and type(syn.request) == "function" and syn.request)
	or (type(fluxus) == "table" and type(fluxus.request) == "function" and fluxus.request)
	or (type(http) == "table" and type(http.request) == "function" and http.request)
	or nil

local getGC = (type(getgc) == "function" and getgc) or nil
local copyClip = setclipboard or toclipboard or (syn and syn.write_clipboard) or nil
local saveFile = (type(writefile) == "function" and writefile) or nil
local loadFile = (type(readfile) == "function" and readfile) or nil
local hasFile = (type(isfile) == "function" and isfile) or nil
local removeFile = (type(delfile) == "function" and delfile) or nil
local PENDING_RUNS_FILE = "AAVault_PendingRuns_" .. tostring(LP.Name) .. ".json"
local BASE_API = WEB_URL:gsub("/api/sync.*$", "")

local function savePendingRunsQueue(entries)
	if not saveFile or type(entries) ~= "table" or #entries == 0 then return end
	pcall(function()
		local existing = {}
		if loadFile and (not hasFile or hasFile(PENDING_RUNS_FILE)) then
			local okR, raw = pcall(loadFile, PENDING_RUNS_FILE)
			if okR and type(raw) == "string" and #raw > 2 then
				local okD, dec = pcall(function() return HttpService:JSONDecode(raw) end)
				if okD and type(dec) == "table" then existing = dec end
			end
		end
		local merged, seen = {}, {}
		local function pushList(list)
			for _, r in ipairs(list) do
				if type(r) == "table" and r.id then
					local key = tostring(r.runId or r.ts or r.t) .. "|" .. tostring(r.kind) .. "|" .. tostring(r.id) .. "|" .. tostring(r.tier or "")
					if not seen[key] then
						seen[key] = true
						merged[#merged + 1] = {
							t = r.t, ts = r.ts, kind = r.kind, id = r.id, name = r.name,
							rarity = r.rarity, qty = r.qty, src = r.src, iconId = r.iconId,
							tier = r.tier, runId = r.runId, stageName = r.stageName,
							stageWorld = r.stageWorld, stageMap = r.stageMap,
							stageDifficulty = r.stageDifficulty, stageGamemode = r.stageGamemode,
							stageWaves = r.stageWaves, stageTimer = r.stageTimer,
							stageImageId = r.stageImageId,
						}
					end
				end
			end
		end
		pushList(entries)
		pushList(existing)
		while #merged > 80 do table.remove(merged) end
		saveFile(PENDING_RUNS_FILE, HttpService:JSONEncode(merged))
	end)
end

local function clearPendingRunsQueue()
	if removeFile then
		pcall(function()
			if not hasFile or hasFile(PENDING_RUNS_FILE) then removeFile(PENDING_RUNS_FILE) end
		end)
	elseif saveFile then
		pcall(saveFile, PENDING_RUNS_FILE, "[]")
	end
end

local function restorePendingRunsQueue()
	if not loadFile then return 0 end
	local count = 0
	pcall(function()
		if hasFile and not hasFile(PENDING_RUNS_FILE) then return end
		local okR, raw = pcall(loadFile, PENDING_RUNS_FILE)
		if not okR or type(raw) ~= "string" or #raw < 3 then return end
		local okD, dec = pcall(function() return HttpService:JSONDecode(raw) end)
		if not okD or type(dec) ~= "table" or #dec == 0 then return end
		local seen = {}
		for _, rw in ipairs(Hub.Rewards) do
			seen[tostring(rw.runId or rw.ts or rw.t) .. "|" .. tostring(rw.kind) .. "|" .. tostring(rw.id) .. "|" .. tostring(rw.tier or "")] = true
		end
		for i = #dec, 1, -1 do
			local r = dec[i]
			if type(r) == "table" and r.id then
				local k = tostring(r.runId or r.ts or r.t) .. "|" .. tostring(r.kind) .. "|" .. tostring(r.id) .. "|" .. tostring(r.tier or "")
				if not seen[k] then
					seen[k] = true
					table.insert(Hub.Rewards, 1, r)
					count = count + 1
				end
			end
		end
		if count > 0 then
			Hub.UnsentRewards = true
			Hub.PendingQueueSeq = Hub.PendingQueueSeq + 1
		end
	end)
	return count
end

local B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
local nativeB64 =
	(type(crypt) == "table" and (type(crypt.base64encode) == "function" and crypt.base64encode or type(crypt.base64_encode) == "function" and crypt.base64_encode))
	or (type(base64_encode) == "function" and base64_encode)
	or (type(base64encode) == "function" and base64encode)
	or (type(syn) == "table" and type(syn.crypt) == "table" and type(syn.crypt.base64) == "table" and type(syn.crypt.base64.encode) == "function" and syn.crypt.base64.encode)
	or nil

local function b64Encode(data)
	if nativeB64 then
		local ok, res = pcall(nativeB64, data)
		if ok and type(res) == "string" and #res > 0 then return res end
	end
	local len = #data
	local out = table.create(math.ceil(len / 3) * 4)
	local oi = 0
	for i = 1, len, 3 do
		local a = string.byte(data, i) or 0
		local b = string.byte(data, i + 1)
		local c = string.byte(data, i + 2)
		local n = bit32.lshift(a, 16) + bit32.lshift(b or 0, 8) + (c or 0)
		local c1 = bit32.extract(n, 18, 6) + 1
		local c2 = bit32.extract(n, 12, 6) + 1
		local c3 = bit32.extract(n, 6, 6) + 1
		local c4 = bit32.extract(n, 0, 6) + 1
		oi = oi + 1; out[oi] = string.sub(B64_CHARS, c1, c1)
		oi = oi + 1; out[oi] = string.sub(B64_CHARS, c2, c2)
		oi = oi + 1; out[oi] = b and string.sub(B64_CHARS, c3, c3) or "="
		oi = oi + 1; out[oi] = c and string.sub(B64_CHARS, c4, c4) or "="
	end
	return table.concat(out)
end

------------------------------------------------------------------
-- 1) GAME DATA & ASSETS (Items, Units, MapIcons, Resource Icons)
------------------------------------------------------------------
local DataFolder = idx(RS, "src.Data")
local function req(name)
	local m = DataFolder and DataFolder:FindFirstChild(name)
	if not m then return {} end
	local ok, r = pcall(require, m)
	if ok and type(r) == "table" then return r end
	return {}
end
local Items, Units = req("Items"), req("Units")

local Assets = idx(RS, "packages.assets")
local ItemModels = Assets and Assets:FindFirstChild("ItemModels")
local MapIcons = Assets and Assets:FindFirstChild("MapIcons")
local GuiAs = Assets and Assets:FindFirstChild("gui")
local OverrideIcons = GuiAs and GuiAs:FindFirstChild("_OverrideItemIcons")

local RES_ICON = {}
local RES_ICON_LOW = {}
pcall(function()
	local res = GuiAs and GuiAs:FindFirstChild("_Resource")
	if res then
		for _, c in ipairs(res:GetChildren()) do
			for _, d in ipairs(c:GetDescendants()) do
				if (d:IsA("ImageLabel") or d:IsA("ImageButton")) and d.Image ~= "" then
					RES_ICON[c.Name] = d.Image
					RES_ICON_LOW[c.Name:lower():gsub("[^a-z0-9]", "")] = d.Image
					break
				end
			end
		end
	end
end)

local RCOL = {
	Common = Color3.fromRGB(160, 160, 172), Uncommon = Color3.fromRGB(110, 200, 120),
	Rare = Color3.fromRGB(90, 160, 255), Epic = Color3.fromRGB(180, 110, 255),
	Legendary = Color3.fromRGB(255, 190, 80), Mythic = Color3.fromRGB(255, 120, 90),
	Secret = Color3.fromRGB(255, 100, 165), Exclusive = Color3.fromRGB(130, 220, 235),
}
local function rcol(r) return RCOL[tostring(r)] or Color3.fromRGB(160, 165, 180) end

local function itemDef(id) return type(Items) == "table" and Items[id] or nil end
local function unitDef(id) return type(Units) == "table" and Units[id] or nil end
local function iName(id) local d = itemDef(id); return (type(d) == "table" and d.name) or tostring(id) end
local function iRarity(id) local d = itemDef(id); return (type(d) == "table" and d.rarity) or "Common" end
local function iGroup(id) local d = itemDef(id); return (type(d) == "table" and d.item_group) or "Other" end
local function uName(id) local d = unitDef(id); return (type(d) == "table" and d.name) or tostring(id) end
local function uRarity(id) local d = unitDef(id); return (type(d) == "table" and d.rarity) or "Common" end

local function classifyItemGroup(rawGroup, id, name)
	local g = tostring(rawGroup or "")
	local lg = g:lower()
	local hay = (tostring(id or "") .. " " .. tostring(name or "")):lower()
	if lg:find("portal", 1, true) or hay:find("portal", 1, true) then return "Portals" end
	if lg:find("charm", 1, true) or hay:find("charm", 1, true) then return "Charms" end
	return (g ~= "" and g) or "Other"
end

local function normalizeTierVal(v)
	if type(v) == "number" then
		local n = math.floor(v)
		if n >= 1 and n <= 99 then return "Tier " .. tostring(n) end
	elseif type(v) == "string" then
		local s = v:match("^%s*(.-)%s*$")
		if s and s ~= "" then
			local n1 = s:lower():match("^tier%s*(%d+)$") or s:match("^(%d+)$")
			if n1 then
				local num = tonumber(n1)
				if num and num >= 1 and num <= 99 then return "Tier " .. tostring(math.floor(num)) end
			end
			if s:lower():sub(1, 5) == "tier " then return s:sub(1, 20) end
			if s:match("^[IVXS]+[%+%-]?$") and #s <= 4 then return "Tier " .. s end
		end
	end
	return nil
end

local function tierOrderNum(tierStr)
	if type(tierStr) ~= "string" then return 0 end
	local n = tierStr:match("(%d+)")
	return tonumber(n) or 0
end

local TIER_DIRECT_KEYS = {
	"_portal_tier", "portal_tier", "portalTier", "tier", "_tier", "Tier",
	"charm_tier", "_charm_tier", "charmTier", "item_tier", "_item_tier",
}

local function extractItemTier(u, itemId)
	if type(u) == "table" then
		for _, k in ipairs(TIER_DIRECT_KEYS) do
			local t = normalizeTierVal(rawget(u, k))
			if t then return t end
		end
		local visited = {}
		local function walkTier(tbl, depth)
			if depth > 3 or visited[tbl] then return nil end
			visited[tbl] = true
			for k, v in pairs(tbl) do
				if type(k) == "string" then
					local lk = k:lower()
					if lk:find("tier", 1, true) then
						local t = normalizeTierVal(v)
						if t then return t end
					end
				end
			end
			for _, v in pairs(tbl) do
				if type(v) == "table" then
					local t = walkTier(v, depth + 1)
					if t then return t end
				end
			end
			return nil
		end
		local deep = walkTier(u, 0)
		if deep then return deep end
	end
	local def = itemId and itemDef(itemId) or nil
	if type(def) == "table" then
		for _, k in ipairs(TIER_DIRECT_KEYS) do
			local t = normalizeTierVal(def[k])
			if t then return t end
		end
		if type(def.name) == "string" then
			local mn = def.name:lower():match("tier%s*(%d+)")
			if mn then return "Tier " .. tostring(tonumber(mn)) end
		end
	end
	if type(itemId) == "string" then
		local lid = itemId:lower()
		local m = lid:match("charm[_%-]+(%d+)$")
			or lid:match("portal[_%-]+(%d+)$")
			or lid:match("[_%-]tier[_%-]*(%d+)$")
			or lid:match("[_%-]t(%d+)$")
		if m then return "Tier " .. tostring(tonumber(m)) end
		-- ตามต้นฉบับ 2K v10: ถ้าเป็น Portal และไม่มีตัวเลข tier ให้ใช้ rarity เป็น Tier
		if type(def) == "table" and def.rarity ~= nil then
			local grp = tostring(def.item_group or ""):lower()
			if lid:find("portal", 1, true) or grp:find("portal", 1, true) then
				return tostring(def.rarity)
			end
		end
	end
	return nil
end

local function itemImg(id)
	if not id then return nil end
	if OverrideIcons then
		local l = OverrideIcons:FindFirstChild(tostring(id))
		if l then
			for _, x in ipairs(l:GetDescendants()) do
				if (x:IsA("ImageLabel") or x:IsA("ImageButton")) and x.Image ~= "" then return x.Image end
			end
		end
	end
	local d = itemDef(id)
	if type(d) == "table" then
		for _, k in ipairs({ "icon", "image", "_icon", "_resource_icon" }) do
			local v = d[k]
			if type(v) == "string" and v ~= "" then return v end
		end
	end
	return nil
end

local UnitIconsFolder = (GuiAs and (GuiAs:FindFirstChild("_UnitIcons") or GuiAs:FindFirstChild("UnitIcons")))
	or (Assets and Assets:FindFirstChild("UnitIcons"))

local function unitImg(id)
	if not id then return nil end
	for _, folder in ipairs({ UnitIconsFolder, OverrideIcons }) do
		if folder then
			local l = folder:FindFirstChild(tostring(id))
			if l then
				if (l:IsA("ImageLabel") or l:IsA("ImageButton")) and l.Image ~= "" then return l.Image end
				for _, x in ipairs(l:GetDescendants()) do
					if (x:IsA("ImageLabel") or x:IsA("ImageButton")) and x.Image ~= "" then return x.Image end
				end
			end
		end
	end
	local d = unitDef(id)
	if type(d) == "table" then
		for _, k in ipairs({ "icon", "image", "_icon", "thumbnail", "portrait", "card_image" }) do
			local v = d[k]
			if type(v) == "string" and v ~= "" then return v end
		end
	end
	return nil
end

local function scanGuiCurrencyIcon(keywords)
	local guiCandidates = { "ResultsUI", "HUD", "MainUI", "Currencies", "TopBar", "spawn_units", "LevelRewards" }
	for _, gn in ipairs(guiCandidates) do
		local g = PG:FindFirstChild(gn)
		if g then
			for _, d in ipairs(g:GetDescendants()) do
				if (d:IsA("ImageLabel") or d:IsA("ImageButton")) and d.Image ~= "" and extractAssetId(d.Image) then
					local nm = (d.Name .. " " .. (d.Parent and d.Parent.Name or "") .. " " .. (d.Parent and d.Parent.Parent and d.Parent.Parent.Name or "")):lower()
					for _, kw in ipairs(keywords) do
						if nm:find(kw, 1, true) then return d.Image end
					end
				end
			end
		end
	end
	return nil
end

local function resolveCurrencyIcon(key)
	local k = tostring(key or "")
	local lk = k:lower():gsub("[^a-z0-9]", "")
	if RES_ICON[k] then return RES_ICON[k] end
	if RES_ICON_LOW[lk] then return RES_ICON_LOW[lk] end
	local isPearl = lk:find("pearl", 1, true) or lk:find("summer", 1, true)
	local isHalloween = lk:find("halloween", 1, true) or lk:find("cand", 1, true)
	local isGold = lk:find("gold", 1, true)
	local isGem = lk:find("gem", 1, true)

	if isPearl then
		for rn, rimg in pairs(RES_ICON) do
			local lrn = rn:lower()
			if lrn:find("pearl", 1, true) or lrn:find("summer", 1, true) or lrn:find("shell", 1, true) then
				return rimg
			end
		end
		for _, cand in ipairs({ "SummerPearls", "summer_pearls", "Summer_Pearls", "SummerPearl", "summer_pearl", "Pearls", "pearls", "summer2_currency", "summer_currency" }) do
			local im = itemImg(cand)
			if im then return im end
		end
		if type(Items) == "table" then
			for iid, def in pairs(Items) do
				local hay = (tostring(iid) .. " " .. tostring(type(def) == "table" and def.name or "")):lower()
				if hay:find("pearl", 1, true) then
					local im = itemImg(iid)
					if im then return im end
				end
			end
		end
		local hudImg = scanGuiCurrencyIcon({ "pearl", "summerpearl", "summer_pearl" })
		if hudImg then return hudImg end
		if Hub.CurrencyIcons.summerPearls then return Hub.CurrencyIcons.summerPearls end
	elseif isHalloween then
		for rn, rimg in pairs(RES_ICON) do
			local lrn = rn:lower()
			if lrn:find("halloween", 1, true) or lrn:find("cand", 1, true) or lrn:find("pumpkin", 1, true) or lrn:find("spooky", 1, true) then
				return rimg
			end
		end
		for _, cand in ipairs({ "HalloweenCandies", "halloween_candies", "Halloween_Candies", "HalloweenCandy", "halloween_candy", "Candies", "candies", "Candy", "candy", "halloween_currency", "halloween_token" }) do
			local im = itemImg(cand)
			if im then return im end
		end
		if type(Items) == "table" then
			for iid, def in pairs(Items) do
				local hay = (tostring(iid) .. " " .. tostring(type(def) == "table" and def.name or "")):lower()
				if hay:find("halloween", 1, true) or hay:find("cand", 1, true) then
					local im = itemImg(iid)
					if im then return im end
				end
			end
		end
		local hudImg = scanGuiCurrencyIcon({ "halloweencand", "halloween", "candies", "candy" })
		if hudImg then return hudImg end
		if Hub.CurrencyIcons.halloweenCandies then return Hub.CurrencyIcons.halloweenCandies end
	elseif isGold then
		return RES_ICON.Gold or RES_ICON_LOW.gold or scanGuiCurrencyIcon({ "goldreward", "gold" }) or "rbxassetid://100751534594369"
	elseif isGem then
		return RES_ICON.Gems or RES_ICON_LOW.gems or RES_ICON_LOW.gem or scanGuiCurrencyIcon({ "gemreward", "gem" }) or "rbxassetid://71405874061254"
	end
	local directItem = itemImg(k)
	if directItem then return directItem end
	for rn, rimg in pairs(RES_ICON) do
		local lrn = rn:lower():gsub("[^a-z0-9]", "")
		if #lrn >= 3 and (lk:find(lrn, 1, true) or lrn:find(lk, 1, true)) then
			return rimg
		end
	end
	return nil
end

function Hub.RefreshCurrencyIcons()
	local gImg = resolveCurrencyIcon("gold")
	local gmImg = resolveCurrencyIcon("gems")
	local spImg = resolveCurrencyIcon("summer_pearls")
	local hcImg = resolveCurrencyIcon("halloween_candies")
	if gImg then Hub.CurrencyIcons.gold = gImg end
	if gmImg then Hub.CurrencyIcons.gems = gmImg end
	if spImg then Hub.CurrencyIcons.summerPearls = spImg end
	if hcImg then Hub.CurrencyIcons.halloweenCandies = hcImg end
end

local function itemModel(id)
	if not (ItemModels and id) then return nil end
	local d = itemDef(id)
	local key = (type(d) == "table" and d._use_item_model) or id
	local m = ItemModels:FindFirstChild(tostring(key))
	if m and (m:IsA("Model") or m:IsA("BasePart")) then return m end
	return nil
end

local function firstImageInside(inst)
	if not inst then return nil end
	if (inst:IsA("ImageLabel") or inst:IsA("ImageButton")) and inst.Image ~= "" then return inst.Image end
	for _, d in ipairs(inst:GetDescendants()) do
		if (d:IsA("ImageLabel") or d:IsA("ImageButton")) and d.Image ~= "" then return d.Image end
	end
	return nil
end

local function normKey(s)
	return tostring(s or ""):lower():gsub("[^a-z0-9]", "")
end

local function mapImage(mapId, world, stageName, stageId, isLobby)
	if MapIcons then
		local directKeys = isLobby and { "lobby" } or { mapId, world, stageId, stageName }
		for _, key in ipairs(directKeys) do
			if key and tostring(key) ~= "" then
				local f = MapIcons:FindFirstChild(tostring(key))
				local img = firstImageInside(f)
				if img then return img end
			end
		end
		if not isLobby then
			local wanted = {}
			for _, key in ipairs({ mapId, world, stageId, stageName }) do
				local nk = normKey(key)
				if #nk >= 3 then wanted[#wanted + 1] = nk end
			end
			if #wanted > 0 then
				for _, child in ipairs(MapIcons:GetChildren()) do
					local cn = normKey(child.Name)
					if #cn >= 3 and cn ~= "lobby" then
						for _, w in ipairs(wanted) do
							if cn == w or w:find(cn, 1, true) or cn:find(w, 1, true) then
								local img = firstImageInside(child)
								if img then return img end
							end
						end
					end
				end
			end
		end
	end
	-- Fallback: ตรวจรูปด่านจาก ResultsUI / GameLevelInfo ใน PlayerGui
	if not isLobby then
		for _, guiName in ipairs({ "ResultsUI", "GameLevelInfo" }) do
			local g = PG:FindFirstChild(guiName)
			if g then
				for _, d in ipairs(g:GetDescendants()) do
					if (d:IsA("ImageLabel") or d:IsA("ImageButton")) and d.Image ~= "" then
						local dn = d.Name:lower()
						if (dn:find("map") or dn:find("stage") or dn:find("level") or dn:find("banner") or dn:find("thumb")) and extractAssetId(d.Image) then
							return d.Image
						end
					end
				end
			end
		end
	end
	return nil
end

------------------------------------------------------------------
-- 1B) REAL IN-GAME TEXTURE SCANNER & AUTO-UPLOADER (v2.6.0)
------------------------------------------------------------------
local function openEditableImageSafe(assetId)
	local candidates = {}
	local hasContent = (type(Content) == "table" or type(Content) == "userdata") and type(Content.fromUri) == "function"
	local uriAsset = "rbxassetid://" .. assetId
	local uriThumb = "rbxthumb://type=Asset&id=" .. assetId .. "&w=420&h=420"
	if hasContent then
		local okC, cObj = pcall(Content.fromUri, uriAsset)
		if okC and cObj then candidates[#candidates + 1] = cObj end
	end
	candidates[#candidates + 1] = uriAsset
	if hasContent then
		local okT, tObj = pcall(Content.fromUri, uriThumb)
		if okT and tObj then candidates[#candidates + 1] = tObj end
	end
	candidates[#candidates + 1] = uriThumb

	local lastErr = "unsupported"
	for _, cand in ipairs(candidates) do
		local ok, ei = pcall(function()
			return AssetService:CreateEditableImageAsync(cand)
		end)
		if ok and ei then return ei, nil end
		lastErr = tostring(ei)
	end
	return nil, lastErr
end

function Hub.UploadGameAsset(imgUri, kind, label, maxDim, useAlpha)
	local assetId = extractAssetId(imgUri)
	if not assetId then return false, "no_id" end
	if not httpRequest or Hub.HttpBlocked then return false, "no_http" end
	if Hub.UploadedAssets[assetId] then return true, "cached" end
	if Hub.UploadTried[assetId] then return false, "tried" end
	Hub.UploadTried[assetId] = true

	-- 1) เช็คก่อนว่าเซิร์ฟเวอร์มีรูปนี้แล้วหรือยัง (จะได้ไม่อัปซ้ำและประหยัดโควต้า)
	local okChk, chkRes = pcall(function()
		return httpRequest({
			Url = BASE_API .. "/api/asset-exists?id=" .. assetId,
			Method = "GET",
			Headers = { ["Accept"] = "application/json" },
		})
	end)
	if okChk and chkRes then
		local chkBody = tostring(chkRes.Body or chkRes.body or "")
		if chkBody:find('"exists":true') then
			Hub.UploadedAssets[assetId] = true
			return true, "exists"
		end
	end

	-- 2) Preload รูปในเกมก่อนดึงพิกเซลจริง
	pcall(function() ContentProvider:PreloadAsync({ "rbxassetid://" .. assetId }) end)

	-- 3) อ่านรูปจริงจาก Roblox Client ด้วย AssetService:CreateEditableImageAsync
	local ei, openErr = openEditableImageSafe(assetId)
	if not ei then
		local low = tostring(openErr):lower()
		if low:find("permission") or low:find("owned") or low:find("not permitted") or low:find("denied") or low:find("access") then
			Hub.AssetStatus = "Roblox ล็อกอ่านรูป (" .. tostring(label or assetId):sub(1, 14) .. ")"
		else
			Hub.AssetStatus = "ดึงรูปไม่ได้: " .. tostring(openErr):gsub("[%c]+", " "):sub(1, 24)
		end
		pcall(Hub.Render)
		return false, "locked:" .. tostring(openErr)
	end

	local okRead, rawBytes, tw, th, channels = pcall(function()
		local sz = ei.Size
		local sw = math.max(1, math.floor(sz.X))
		local sh = math.max(1, math.floor(sz.Y))
		local cap = maxDim or 128
		local scale = math.min(1, cap / math.max(sw, sh))
		local dstW = math.max(1, math.floor(sw * scale + 0.5))
		local dstH = math.max(1, math.floor(sh * scale + 0.5))
		local ch = useAlpha and 4 or 3

		local pixBuf, pixTbl = nil, nil
		if type(ei.ReadPixelsBuffer) == "function" then
			local okB, b = pcall(function() return ei:ReadPixelsBuffer(Vector2.zero, sz) end)
			if okB and b then pixBuf = b end
		end
		if not pixBuf and type(ei.ReadPixels) == "function" then
			local okT, t = pcall(function() return ei:ReadPixels(Vector2.zero, sz) end)
			if okT and type(t) == "table" then pixTbl = t end
		end
		if not pixBuf and not pixTbl then error("no_pixel_reader") end

		local chunks = table.create(dstW * dstH)
		local ci = 0
		if pixBuf then
			for y = 0, dstH - 1 do
				local sy = math.min(sh - 1, math.floor((y + 0.5) * sh / dstH))
				local rowOff = sy * sw * 4
				for x = 0, dstW - 1 do
					local sx = math.min(sw - 1, math.floor((x + 0.5) * sw / dstW))
					local off = rowOff + sx * 4
					local r = buffer.readu8(pixBuf, off)
					local g = buffer.readu8(pixBuf, off + 1)
					local b = buffer.readu8(pixBuf, off + 2)
					ci = ci + 1
					if ch == 4 then
						local a = buffer.readu8(pixBuf, off + 3)
						chunks[ci] = string.char(r, g, b, a)
					else
						chunks[ci] = string.char(r, g, b)
					end
				end
			end
		else
			for y = 0, dstH - 1 do
				local sy = math.min(sh - 1, math.floor((y + 0.5) * sh / dstH))
				local rowOff = sy * sw * 4
				for x = 0, dstW - 1 do
					local sx = math.min(sw - 1, math.floor((x + 0.5) * sw / dstW))
					local off = rowOff + sx * 4
					local r = math.clamp(math.floor((pixTbl[off + 1] or 0) * 255 + 0.5), 0, 255)
					local g = math.clamp(math.floor((pixTbl[off + 2] or 0) * 255 + 0.5), 0, 255)
					local b = math.clamp(math.floor((pixTbl[off + 3] or 0) * 255 + 0.5), 0, 255)
					ci = ci + 1
					if ch == 4 then
						local a = math.clamp(math.floor((pixTbl[off + 4] or 1) * 255 + 0.5), 0, 255)
						chunks[ci] = string.char(r, g, b, a)
					else
						chunks[ci] = string.char(r, g, b)
					end
				end
			end
		end
		return table.concat(chunks), dstW, dstH, ch
	end)

	pcall(function() ei:Destroy() end)
	if not okRead or type(rawBytes) ~= "string" or #rawBytes == 0 then
		Hub.AssetStatus = "อ่านพิกเซลไม่สำเร็จ"
		pcall(Hub.Render)
		return false, "read_failed"
	end

	-- 4) เข้ารหัส Base64 แล้วส่งให้เว็บแปลงเป็น PNG แท้เก็บถาวร
	local payloadJson = HttpService:JSONEncode({
		assetId = assetId,
		kind = kind or "stage",
		label = tostring(label or assetId):sub(1, 64),
		width = tw,
		height = th,
		channels = channels,
		data = b64Encode(rawBytes),
	})

	local okPost, res = pcall(function()
		return httpRequest({
			Url = BASE_API .. "/api/asset-upload",
			Method = "POST",
			Headers = {
				["Content-Type"] = "application/json",
				["Accept"] = "application/json",
			},
			Body = payloadJson,
		})
	end)
	if not okPost or not res then
		Hub.AssetStatus = "อัปรูปไม่สำเร็จ (เครือข่าย)"
		pcall(Hub.Render)
		return false, "post_error"
	end
	local code = tonumber(res.StatusCode or res.status_code or res.Status or res.status) or 0
	local body = tostring(res.Body or res.body or "")
	if code >= 200 and code < 300 and body:find('"ok":true') then
		Hub.UploadedAssets[assetId] = true
		Hub.AssetUploadCount = Hub.AssetUploadCount + 1
		Hub.AssetStatus = "อัปรูปเกมแล้ว " .. tostring(Hub.AssetUploadCount) .. " รูป"
		if kind == "stage" and Hub.Flags.Notify then
			pcall(function()
				Hub.Toast("info", "อัปรูปด่านจริงเข้าเว็บแล้ว", tostring(label or assetId) .. " (" .. tostring(tw) .. "x" .. tostring(th) .. ")", Color3.fromRGB(56, 210, 230), imgUri)
			end)
		end
		pcall(Hub.Render)
		return true, "uploaded"
	end
	Hub.AssetStatus = "อัปรูป HTTP " .. tostring(code)
	pcall(Hub.Render)
	return false, "http_" .. tostring(code)
end

function Hub.ScanAndUploadGameAssets(force)
	if not Hub.Running or not httpRequest or Hub.HttpBlocked then return end
	if Hub.AssetScanBusy then return end
	Hub.AssetScanBusy = true
	if force then
		for k in pairs(Hub.UploadTried) do
			if not Hub.UploadedAssets[k] then Hub.UploadTried[k] = nil end
		end
		Hub.AssetStatus = "กำลังสแกนรูปจากเกม..."
		pcall(Hub.Render)
	end

	task.spawn(function()
		local uploaded, already, locked = 0, 0, 0
		pcall(function()
			local queue = {}
			local queuedId = {}
			local function enqueue(imgUri, kind, label, maxDim, useAlpha)
				local aid = extractAssetId(imgUri)
				if not aid or queuedId[aid] or #queue >= 56 then return end
				queuedId[aid] = true
				queue[#queue + 1] = { aid = aid, uri = imgUri, kind = kind, label = label, maxDim = maxDim, useAlpha = useAlpha }
			end

			pcall(Hub.RefreshCurrencyIcons)

			-- 1) รูปด่านปัจจุบัน + ไอคอนสกุลเงินหลัก (Gold / Gems / Summer Pearls) ความสำคัญสูงสุด
			if Hub.Stage and Hub.Stage.mapImg then
				enqueue(Hub.Stage.mapImg, "stage", Hub.Stage.name or Hub.Stage.map or "Stage", 160, false)
			end
			if Hub.CurrencyIcons.summerPearls then
				enqueue(Hub.CurrencyIcons.summerPearls, "currency", "Summer Pearls", 72, true)
			end
			if Hub.CurrencyIcons.halloweenCandies then
				enqueue(Hub.CurrencyIcons.halloweenCandies, "currency", "Halloween Candies", 72, true)
			end
			if Hub.CurrencyIcons.gold then
				enqueue(Hub.CurrencyIcons.gold, "currency", "Gold", 72, true)
			end
			if Hub.CurrencyIcons.gems then
				enqueue(Hub.CurrencyIcons.gems, "currency", "Gems", 72, true)
			end
			if Hub.CurrencyIcons.traitReroll then
				enqueue(Hub.CurrencyIcons.traitReroll, "currency", "Reroll Token", 72, true)
			end
			-- 1.5) ไอคอนยูนิตในทีม (ถ้าตัวเกมมีไฟล์ไอคอน 2D)
			for _, u in ipairs(Hub.TeamList or {}) do
				if u.img then enqueue(u.img, "unit", u.name or u.id, 96, true) end
			end
			-- 2) รูปด่าน + ไอคอนของรางวัลในประวัติจบด่านล่าสุด
			for i = 1, math.min(#Hub.Rewards, 24) do
				local rw = Hub.Rewards[i]
				if rw.stageImg then enqueue(rw.stageImg, "stage", rw.stageName or rw.stageMap or "Stage", 160, false) end
				if rw.img then enqueue(rw.img, rw.kind or "item", rw.name or rw.id, 72, true) end
			end
			-- 3) ไอคอนสกุลเงิน/ทรัพยากรในเกม (_Resource)
			for resName, resUri in pairs(RES_ICON) do
				enqueue(resUri, "currency", resName, 72, true)
			end
			-- 4) ไอคอนไอเทมสาย Reroll (Star Remnant, Limited, Broken Star, Stat Cube, Cursed Token) + ไอเทมในกระเป๋า
			for _, it in ipairs(Hub.Bag or {}) do
				if it.img then
					local hay = (tostring(it.id or "") .. " " .. tostring(it.name or "")):lower()
					if hay:find("remnant", 1, true) or hay:find("broken_star", 1, true) or hay:find("reroll", 1, true) or hay:find("stat_cube", 1, true) or hay:find("stat cube", 1, true) or hay:find("sukuna_finger", 1, true) or hay:find("cursed token", 1, true) then
						enqueue(it.img, "item", it.name or it.id, 72, true)
					end
				end
			end
			local itemCount = 0
			for _, it in ipairs(Hub.Bag or {}) do
				if it.img and itemCount < 28 then
					itemCount = itemCount + 1
					enqueue(it.img, "item", it.name or it.id, 72, true)
				end
			end
			-- 5) รูปด่านอื่นๆ ใน MapIcons (สูงสุดรวม 56 รูป)
			if MapIcons then
				for _, child in ipairs(MapIcons:GetChildren()) do
					if #queue >= 56 then break end
					local img = firstImageInside(child)
					if img then enqueue(img, "stage", child.Name, 160, false) end
				end
			end

			-- เช็คหลาย ID พร้อมกันทีเดียวเพื่อข้ามรูปที่เคยอัปแล้วโดยไม่เปลือง Request
			for startIdx = 1, #queue, 24 do
				local idsBatch = {}
				for j = startIdx, math.min(#queue, startIdx + 23) do
					local aid = queue[j].aid
					if not Hub.UploadedAssets[aid] then idsBatch[#idsBatch + 1] = aid end
				end
				if #idsBatch > 0 then
					local okB, bRes = pcall(function()
						return httpRequest({
							Url = BASE_API .. "/api/asset-exists?ids=" .. table.concat(idsBatch, ","),
							Method = "GET",
							Headers = { ["Accept"] = "application/json" },
						})
					end)
					if okB and bRes then
						local decOk, dec = pcall(function()
							return HttpService:JSONDecode(tostring(bRes.Body or bRes.body or ""))
						end)
						if decOk and type(dec) == "table" and type(dec.existing) == "table" then
							for _, exId in ipairs(dec.existing) do
								Hub.UploadedAssets[tostring(exId)] = true
							end
						end
					end
				end
			end

			for _, job in ipairs(queue) do
				if not Hub.Running then break end
				if Hub.UploadedAssets[job.aid] then
					already = already + 1
				else
					local _, status = Hub.UploadGameAsset(job.uri, job.kind, job.label, job.maxDim, job.useAlpha)
					if status == "uploaded" then
						uploaded = uploaded + 1
						task.wait(0.4)
					elseif status == "exists" or status == "cached" then
						already = already + 1
					else
						locked = locked + 1
						if locked >= 3 and uploaded == 0 and tostring(status):find("locked:") then
							break
						end
						task.wait(0.25)
					end
				end
			end
		end)

		Hub.AssetScanBusy = false
		if uploaded > 0 then
			Hub.AssetStatus = "อัปรูปเกมแล้ว " .. tostring(Hub.AssetUploadCount) .. " รูป"
		elseif already > 0 and locked == 0 then
			Hub.AssetStatus = "รูปเกมครบแล้ว (" .. tostring(already) .. " รูป)"
		end
		if force then
			local msg
			if uploaded > 0 then
				msg = "อัปโหลดใหม่ " .. tostring(uploaded) .. " รูป • มีแล้ว " .. tostring(already) .. " รูป"
			elseif already > 0 and locked == 0 then
				msg = "รูปด่านและไอคอนที่มีอยู่ถูกอัปขึ้นเว็บครบแล้ว (" .. tostring(already) .. " รูป)"
			else
				msg = "Roblox ล็อกสิทธิ์ EditableImage บน Asset เกมนี้ (ใช้รูป Wiki/ไอคอนแทน)"
			end
			pcall(function()
				Hub.Toast("info", "สแกนรูปจากเกมเสร็จแล้ว", msg, uploaded > 0 and Color3.fromRGB(16, 245, 160) or Color3.fromRGB(255, 190, 80), Hub.Stage and Hub.Stage.mapImg)
			end)
		end
		pcall(Hub.Render)
	end)
end

------------------------------------------------------------------
-- 2) PROFILE (scoreProfile แม่นยำ) + STATS + TEAM + BAG + STAGE
------------------------------------------------------------------
local function scoreProfile(o)
	local s = 0
	local col = rawget(o, "collection")
	if type(col) == "table" then
		s = s + 1
		if type(rawget(col, "owned_units")) == "table" then s = s + 3 end
		if type(rawget(col, "equipped_units")) == "table" then s = s + 2 end
	end
	local inv = rawget(o, "inventory")
	if type(inv) == "table" then
		s = s + 1
		if type(rawget(inv, "normal_items")) == "table" then s = s + 2 end
	end
	if type(rawget(o, "loadouts_v2")) == "table" then s = s + 2 end
	if type(rawget(o, "gold_amount")) == "number" then s = s + 1 end
	return s
end

local function findProfile()
	if Hub.Profile and scoreProfile(Hub.Profile) >= 9 then return Hub.Profile end
	if type(getGC) ~= "function" then return Hub.Profile end
	local okGc, list = pcall(getGC, true)
	if not okGc or type(list) ~= "table" then return Hub.Profile end
	local best, bestScore = nil, 0
	for _, o in ipairs(list) do
		if type(o) == "table" then
			local ok, sc = pcall(scoreProfile, o)
			if ok and sc > bestScore then best, bestScore = o, sc end
		end
	end
	if best and bestScore >= 6 then
		Hub.Profile = best
		return best
	end
	return Hub.Profile
end

function Hub.SnapStats()
	local t = { _res = {} }
	local s = LP:FindFirstChild("_stats")
	if s then
		for _, c in ipairs(s:GetChildren()) do
			if c:IsA("ValueBase") then
				local ok, v = pcall(function() return c.Value end)
				if ok and type(v) == "number" then
					local nm = c.Name
					local low = nm:lower()
					t[nm] = v
					if low:sub(1, 9) == "_resource" and #nm > 9 then
						local rk = nm:sub(10)
						t._res[rk] = v
					elseif low:find("pearl", 1, true) or low:find("summer", 1, true) or low:find("halloween", 1, true) or low:find("cand", 1, true) then
						t._res[nm] = v
					end
				end
			end
		end
	end
	local p = findProfile()
	if p then
		local scalarFields = {
			"gold_amount", "gem_amount", "player_xp", "trophies",
			"rebirth_tokens", "trait_reroll_tokens", "curse_reroll_tokens", "behelit_xp",
		}
		for _, sf in ipairs(scalarFields) do
			local pv = rawget(p, sf)
			if type(pv) == "number" and (t[sf] == nil or pv > t[sf]) then
				t[sf] = pv
			end
		end
		for _, resField in ipairs({ "resources", "_resources" }) do
			local rTbl = rawget(p, resField)
			if type(rTbl) == "table" then
				for rk, rv in pairs(rTbl) do
					if type(rv) == "number" then
						local keyStr = tostring(rk)
						if t._res[keyStr] == nil or rv > t._res[keyStr] then
							t._res[keyStr] = rv
						end
					end
				end
			end
		end
		local inv = rawget(p, "inventory")
		local ni = type(inv) == "table" and rawget(inv, "normal_items") or nil
		if type(ni) == "table" then
			for id, amt in pairs(ni) do
				if type(id) == "string" and type(amt) == "number" and amt > 0 then
					local lid = id:lower()
					if lid:find("pearl", 1, true) or lid == "halloweencandies" or lid == "halloween_candies" then
						if t._res[id] == nil or amt > t._res[id] then t._res[id] = amt end
					end
				end
			end
		end
	end

	-- หาค่า Summer Pearls จริงจาก _stats._resource* / profile.resources / fallback stats.resource
	local pearlVal = nil
	for rk, rv in pairs(t._res) do
		local lrk = rk:lower()
		if lrk:find("pearl", 1, true) then
			pearlVal = rv
			break
		end
	end
	if pearlVal == nil then
		for rk, rv in pairs(t._res) do
			local lrk = rk:lower()
			if lrk:find("summer", 1, true) then
				pearlVal = rv
				break
			end
		end
	end
	if pearlVal == nil and type(t.resource) == "number" then
		pearlVal = t.resource
	end
	t.summer_pearls = pearlVal or 0

	-- หาค่า Halloween Token (HalloweenCandies) จาก profile.resources / _stats._resourceHalloweenCandies
	local candyVal = nil
	for rk, rv in pairs(t._res) do
		local lrk = rk:lower():gsub("[^a-z0-9]", "")
		if lrk == "halloweencandies" or lrk == "halloweencandy" or lrk == "halloweentokens" or lrk == "halloweentoken" then
			candyVal = rv
			break
		end
	end
	if candyVal == nil then
		for rk, rv in pairs(t._res) do
			local lrk = rk:lower()
			if lrk:find("halloween", 1, true) or lrk:find("cand", 1, true) then
				candyVal = rv
				break
			end
		end
	end
	if candyVal == nil and type(t._resourceHalloweenCandies) == "number" then
		candyVal = t._resourceHalloweenCandies
	end
	t.halloween_candies = candyVal or 0

	pcall(Hub.RefreshCurrencyIcons)
	Hub.CurrentStats = t
	local lvNum = parseQty(txt(PG:FindFirstChild("spawn_units"), "Main.Desc.Level"))
	if lvNum <= 0 then
		lvNum = safeNum(t.player_level or t.level or t.Level)
	end
	if lvNum <= 0 then
		local ls = LP:FindFirstChild("leaderstats")
		if ls then
			local lvObj = ls:FindFirstChild("Level") or ls:FindFirstChild("Lvl") or ls:FindFirstChild("level")
			if lvObj and lvObj:IsA("ValueBase") then lvNum = parseQty(lvObj.Value) end
		end
	end
	if lvNum <= 0 and p then
		lvNum = safeNum(rawget(p, "level") or rawget(p, "player_level"))
	end
	if lvNum > 0 then Hub.PlayerLevel = math.floor(lvNum) end
	return t
end

local function guiUnitModels()
	local map = {}
	local su = PG:FindFirstChild("spawn_units")
	local uf = su and idx(su, "Lives.Frame.Units")
	if uf then
		for _, slot in ipairs(uf:GetChildren()) do
			local sn = tonumber(slot.Name)
			if sn then
				local view = slot:FindFirstChild("View", true)
				local wm = view and view:FindFirstChildOfClass("WorldModel")
				local mdl = wm and wm:FindFirstChildOfClass("Model")
				if mdl then map[sn] = mdl end
			end
		end
	end
	return map
end

local function extractTraits(u)
	local traits = u and (u.traits or u._traits or u.trait)
	local out = {}
	if type(traits) == "table" then
		for tk, tv in pairs(traits) do
			if type(tv) == "string" and tv ~= "" then out[#out + 1] = tv
			elseif tv == true then out[#out + 1] = tostring(tk) end
		end
	elseif type(traits) == "string" and traits ~= "" then
		out[1] = traits
	end
	return out
end

function Hub.ReadTeam()
	local out = {}
	local p = findProfile()
	if not p then Hub.Team = {}; Hub.TeamList = {}; return out end
	local col = rawget(p, "collection")
	local ou = type(col) == "table" and rawget(col, "owned_units") or nil
	if type(ou) ~= "table" then Hub.Team = {}; Hub.TeamList = {}; return out end
	local models = guiUnitModels()
	local ingLv = type(col) == "table" and rawget(col, "unit_ingame_levels") or nil

	local function push(slot, uuid)
		local u = ou[uuid]
		if type(u) ~= "table" then return end
		local uid = tostring(u.unit_id or u.id or "")
		if uid == "" then return end
		local lv = safeNum(u.level or u._level or u.xp_level)
		if lv <= 0 and type(ingLv) == "table" and type(ingLv[uuid]) == "number" then
			lv = math.floor(ingLv[uuid])
		end
		if lv <= 0 then lv = 1 end
		local uImg = unitImg(uid)
		out[slot] = {
			slot = slot,
			uuid = tostring(uuid),
			id = uid,
			name = uName(uid),
			rarity = uRarity(uid),
			shiny = u.shiny == true,
			level = lv,
			img = uImg,
			iconId = extractAssetId(uImg),
			traits = extractTraits(u),
			model = models[slot],
		}
	end

	local eq = rawget(col, "equipped_units")
	if type(eq) == "table" then
		for slot, uuid in pairs(eq) do
			local sn = tonumber(slot)
			if sn and type(uuid) == "string" then push(sn, uuid) end
		end
	end
	if next(out) == nil then
		for uuid, u in pairs(ou) do
			if type(u) == "table" and type(u.equipped_slot) == "number" then
				push(u.equipped_slot, uuid)
			end
		end
	end
	if next(out) == nil and type(rawget(p, "loadouts_v2")) == "table" then
		for _, ld in pairs(rawget(p, "loadouts_v2")) do
			if type(ld) == "table" then
				for slot, uuid in pairs(ld) do
					local sn = tonumber(slot)
					if sn and type(uuid) == "string" and ou[uuid] then push(sn, uuid) end
				end
				if next(out) ~= nil then break end
			end
		end
	end

	local list = {}
	for slot = 1, 6 do
		if out[slot] then list[#list + 1] = out[slot] end
	end
	Hub.Team = out
	Hub.TeamList = list
	return out
end

function Hub.ReadBag()
	local out = {}
	local p = findProfile()
	if not p then Hub.Bag = {}; return out, 0, 0, 0 end
	local uTotal, nKinds, ownedUnitsCount = 0, 0, 0

	local inv = rawget(p, "inventory")
	if type(inv) == "table" then
		local ni = rawget(inv, "normal_items")
		if type(ni) == "table" then
			for id, amt in pairs(ni) do
				local q = safeNum(amt)
				if type(id) == "string" and q > 0 then
					nKinds = nKinds + 1
					local img = itemImg(id)
					local nm = iName(id)
					local grp = classifyItemGroup(iGroup(id), id, nm)
					out[#out + 1] = {
						kind = "normal", id = id, qty = q,
						name = nm, rarity = iRarity(id), group = grp,
						tier = extractItemTier(nil, id),
						img = img, iconId = extractAssetId(img),
					}
				end
			end
		end
		local ui = rawget(inv, "unique_items")
		if type(ui) == "table" then
			local agg, order = {}, {}
			for _, u in pairs(ui) do
				if type(u) == "table" and type(u.item_id) == "string" then
					uTotal = uTotal + 1
					local iid = u.item_id
					local tier = extractItemTier(u, iid)
					local key = iid .. "|" .. tostring(tier or "")
					if not agg[key] then
						agg[key] = { id = iid, tier = tier, qty = 0 }
						order[#order + 1] = key
					end
					agg[key].qty = agg[key].qty + 1
				end
			end
			for _, key in ipairs(order) do
				local rec = agg[key]
				local iid = rec.id
				local img = itemImg(iid)
				local nm = iName(iid)
				local grp = classifyItemGroup(iGroup(iid), iid, nm)
				out[#out + 1] = {
					kind = "unique", id = iid, qty = rec.qty,
					name = nm, rarity = iRarity(iid), group = grp,
					tier = rec.tier,
					img = img, iconId = extractAssetId(img),
				}
			end
		end
	end

	local col = rawget(p, "collection")
	local ou = type(col) == "table" and rawget(col, "owned_units") or nil
	if type(ou) == "table" then
		local agg, order = {}, {}
		for _, u in pairs(ou) do
			if type(u) == "table" and type(u.unit_id) == "string" then
				ownedUnitsCount = ownedUnitsCount + 1
				if not agg[u.unit_id] then agg[u.unit_id] = 0; order[#order + 1] = u.unit_id end
				agg[u.unit_id] = agg[u.unit_id] + 1
			end
		end
		for _, uid in ipairs(order) do
			local uImg = unitImg(uid)
			out[#out + 1] = {
				kind = "unit", id = uid, qty = agg[uid],
				name = uName(uid), rarity = uRarity(uid), group = "Units",
				img = uImg, iconId = extractAssetId(uImg),
			}
		end
	end

	local GROUP_PRIORITY = { Portals = 1, Charms = 2 }
	table.sort(out, function(a, b)
		if a.group ~= b.group then
			local pa = GROUP_PRIORITY[a.group] or 99
			local pb = GROUP_PRIORITY[b.group] or 99
			if pa ~= pb then return pa < pb end
			return tostring(a.group) < tostring(b.group)
		end
		local ta, tb = tierOrderNum(a.tier), tierOrderNum(b.tier)
		if ta ~= tb then return ta > tb end
		return tostring(a.name) < tostring(b.name)
	end)
	Hub.Bag = out
	Hub.BagCounts = { uTotal = uTotal, nKinds = nKinds, ownedUnits = ownedUnitsCount }
	return out, uTotal, nKinds, ownedUnitsCount
end

local function stageSig(st)
	if type(st) ~= "table" then return "true|ล็อบบี้|" end
	return tostring(st.inLobby == true) .. "|" .. tostring(st.name or "") .. "|" .. tostring(st.difficulty or "")
end

local function readMapConfigFallback(mc)
	if not mc then return nil end
	local info = {}
	for _, attrName in ipairs({ "Name", "StageName", "LevelName", "Map", "World", "Gamemode", "Difficulty", "Id" }) do
		local ok, val = pcall(function() return mc:GetAttribute(attrName) end)
		if ok and val ~= nil and tostring(val) ~= "" then
			info[attrName:lower()] = tostring(val)
		end
	end
	for _, ch in ipairs(mc:GetChildren()) do
		if ch:IsA("StringValue") and ch.Value ~= "" then
			info[ch.Name:lower()] = ch.Value
		end
	end
	local name = info.stagename or info.levelname or info.name or info.map or info.world or info.id
	if not name then return nil end
	return {
		name = name,
		id = info.id,
		world = info.world,
		map = info.map,
		_gamemode = info.gamemode,
		_difficulty = info.difficulty,
	}
end

local function readGameLevelInfoMeta(gi)
	if not gi then return nil end
	local name, map, world, difficulty, gamemode = nil, nil, nil, nil, nil
	local function scanLabels(root)
		for _, d in ipairs(root:GetDescendants()) do
			if d:IsA("TextLabel") and d.Visible and d.Text and d.Text ~= "" then
				local dn = d.Name:lower()
				local tx = tostring(d.Text):gsub("^%s+", ""):gsub("%s+$", "")
				if tx ~= "" and not tx:match("^%d+$") and tx:lower() ~= "lobby" and tx ~= "ล็อบบี้" then
					if (dn:find("stage") or dn:find("level") or dn:find("title") or dn == "name") and not name then
						name = tx
					elseif dn:find("map") and not map then
						map = tx
					elseif dn:find("world") and not world then
						world = tx
					elseif dn:find("diff") and not difficulty then
						difficulty = tx
					elseif dn:find("mode") and not gamemode then
						gamemode = tx
					end
				end
			end
		end
	end
	pcall(scanLabels, gi)
	if not name and not map and not world then return nil end
	return {
		name = name or map or world,
		map = map,
		world = world,
		_difficulty = difficulty,
		_gamemode = gamemode,
	}
end

local lastStageSignature = nil
function Hub.UpdateLocation()
	local isLobbyFlag = nil
	local raw = nil
	local mc = workspace:FindFirstChild("_MAP_CONFIG")
	if mc then
		local isL = mc:FindFirstChild("IsLobby")
		if isL and isL:IsA("BoolValue") then
			isLobbyFlag = (isL.Value == true)
		else
			local okAttr, attrVal = pcall(function() return mc:GetAttribute("IsLobby") end)
			if okAttr and type(attrVal) == "boolean" then
				isLobbyFlag = attrVal
			end
		end
		local gld = mc:FindFirstChild("GetLevelData")
		if gld and gld:IsA("RemoteFunction") then
			local ok, d = pcall(function() return gld:InvokeServer() end)
			if ok and type(d) == "table" then raw = d end
		end
	end
	local wave = 0
	local wv = workspace:FindFirstChild("_wave_num")
	local hasWaveObj = (wv ~= nil)
	if wv and wv:IsA("ValueBase") then wave = tonumber(wv.Value) or 0 end
	local isLast = false
	local il = workspace:FindFirstChild("_is_last_wave")
	local hasLastWaveObj = (il ~= nil)
	if il and il:IsA("ValueBase") then isLast = il.Value == true end

	local enemiesLeft, bossLeft = nil, nil
	local gi = PG:FindFirstChild("GameLevelInfo")
	if gi then
		enemiesLeft = txt(gi, "List_rg.inner.scroll.EnemiesLeft.List.normal.remaining")
		bossLeft = txt(gi, "List_rg.inner.scroll.EnemiesLeft.List.boss.remaining")
	end

	local rawIsLobby = false
	if type(raw) == "table" then
		local rn = tostring(raw.name or ""):lower()
		local ri = tostring(raw.id or ""):lower()
		local rw = tostring(raw.world or ""):lower()
		if raw.is_lobby == true or raw.in_lobby == true or ri == "lobby" or rn == "lobby" or rn == "ล็อบบี้" or (rw == "lobby" and rn == "") then
			rawIsLobby = true
		end
	end

	local inStage = false
	if isLobbyFlag == true then
		inStage = false
	elseif type(raw) == "table" and not rawIsLobby then
		inStage = true
	elseif isLobbyFlag == false or hasWaveObj or hasLastWaveObj or wave > 0 or enemiesLeft ~= nil or bossLeft ~= nil then
		inStage = true
	end

	local st
	if not inStage then
		local mImg = mapImage(nil, nil, nil, nil, true)
		st = {
			inLobby = true,
			name = "ล็อบบี้",
			id = "lobby",
			world = "Lobby",
			map = "lobby",
			wave = 0,
			isLastWave = false,
			mapImg = mImg,
			mapImageId = extractAssetId(mImg),
		}
	elseif type(raw) == "table" and not rawIsLobby then
		local mImg = mapImage(raw.map, raw.world, raw.name, raw.id, false)
		st = {
			inLobby = false,
			name = tostring(raw.name or raw.id or "กำลังเล่นในด่าน"),
			id = raw.id and tostring(raw.id) or nil,
			world = raw.world and tostring(raw.world) or nil,
			map = raw.map and tostring(raw.map) or nil,
			gamemode = raw._gamemode and tostring(raw._gamemode) or nil,
			difficulty = raw._difficulty and tostring(raw._difficulty) or nil,
			locationName = raw._location_name and tostring(raw._location_name) or nil,
			boss = raw.boss and tostring(raw.boss) or nil,
			wave = wave,
			isLastWave = isLast,
			enemiesLeft = enemiesLeft,
			bossLeft = bossLeft,
			mapImg = mImg,
			mapImageId = extractAssetId(mImg),
		}
		Hub.LastValidStage = st
	elseif Hub.LastValidStage and not Hub.LastValidStage.inLobby then
		local prev = Hub.LastValidStage
		st = {
			inLobby = false,
			name = prev.name,
			id = prev.id,
			world = prev.world,
			map = prev.map,
			gamemode = prev.gamemode,
			difficulty = prev.difficulty,
			locationName = prev.locationName,
			boss = prev.boss,
			wave = wave,
			isLastWave = isLast,
			enemiesLeft = enemiesLeft,
			bossLeft = bossLeft,
			mapImg = prev.mapImg,
			mapImageId = prev.mapImageId,
		}
	else
		local fb = readMapConfigFallback(mc) or readGameLevelInfoMeta(gi) or {}
		local mImg = mapImage(fb.map, fb.world, fb.name, fb.id, false)
		st = {
			inLobby = false,
			name = tostring(fb.name or "กำลังเล่นในด่าน"),
			id = fb.id and tostring(fb.id) or nil,
			world = fb.world and tostring(fb.world) or nil,
			map = fb.map and tostring(fb.map) or nil,
			gamemode = fb._gamemode and tostring(fb._gamemode) or nil,
			difficulty = fb._difficulty and tostring(fb._difficulty) or nil,
			wave = wave,
			isLastWave = isLast,
			enemiesLeft = enemiesLeft,
			bossLeft = bossLeft,
			mapImg = mImg,
			mapImageId = extractAssetId(mImg),
		}
	end
	Hub.Stage = st
	Hub.LastLocationAt = os.clock()

	-- อัปโหลดรูปด่านจริงจากเกมขึ้นเว็บอัตโนมัติ (อัปครั้งเดียวต่อ 1 Asset ID)
	if st.mapImg and st.mapImageId and not Hub.UploadedAssets[st.mapImageId] and not Hub.UploadTried[st.mapImageId] then
		task.spawn(function()
			pcall(Hub.UploadGameAsset, st.mapImg, "stage", st.name or st.map, 160, false)
		end)
	end

	-- อัปเดตแถบด่านใน GUI ในเกม
	if Hub.LocTitle then
		if st.inLobby then
			Hub.LocTitle.Text = "ล็อบบี้ • เตรียมพร้อม"
			if Hub.LocSub then
				Hub.LocSub.Text = "ยังไม่ได้อยู่ในด่าน • เข้าด่านแล้วระบบจะโชว์ข้อมูลสดและรูปด่านอัตโนมัติ"
			end
		else
			Hub.LocTitle.Text = tostring(st.name)
			if Hub.LocSub then
				Hub.LocSub.Text = tostring(st.world or "-") .. " • " .. tostring(st.map or "-") .. " • " .. tostring(st.difficulty or st.gamemode or "-") ..
					"\\nBoss " .. tostring(st.boss or "-") .. " • Wave " .. tostring(st.wave or 0) ..
					(st.enemiesLeft and (" • เหลือ " .. tostring(st.enemiesLeft)) or "")
			end
		end
		if Hub.LocImg then Hub.LocImg.Image = st.mapImg or "" end
	end
	if Hub.UpdateHud then pcall(Hub.UpdateHud) end

	-- เมื่อเปลี่ยนด่านให้ล้างบัฟเฟอร์ของด่านเก่า (ไม่ยิง sync แทรก รอตามรอบเวลา AUTO_SYNC_SEC หรือเมื่อจบด่าน)
	local sig = stageSig(st)
	if lastStageSignature ~= nil and sig ~= lastStageSignature then
		if not st.inLobby then
			Hub.PendingDrops = {}
			Hub.LastFinishRunId = nil
			Hub.LastFinishMeta = nil
		end
	end
	lastStageSignature = sig
	return st
end

------------------------------------------------------------------
-- 3) PAYLOAD BUILDER + WEB SYNC (HTTP + CLIPBOARD + FILE)
------------------------------------------------------------------
local function buildPayloadJson()
	if not Hub.Stage or Hub.Stage.inLobby or (os.clock() - (Hub.LastLocationAt or 0)) > 2 then
		pcall(Hub.UpdateLocation)
	else
		local wvNow = workspace:FindFirstChild("_wave_num")
		if wvNow and wvNow:IsA("ValueBase") then
			Hub.Stage.wave = tonumber(wvNow.Value) or Hub.Stage.wave or 0
		end
	end
	pcall(Hub.SnapStats)
	pcall(Hub.ReadTeam)
	local bagList, uTotal, nKinds, ownedUnitsCount = {}, 0, 0, 0
	pcall(function()
		bagList, uTotal, nKinds, ownedUnitsCount = Hub.ReadBag()
	end)

	local teamOut = {}
	for _, u in ipairs(Hub.TeamList or {}) do
		teamOut[#teamOut + 1] = {
			slot = u.slot,
			id = u.id,
			name = u.name,
			rarity = u.rarity,
			level = u.level,
			shiny = u.shiny == true,
			iconId = u.iconId,
			traits = u.traits or {},
		}
	end

	local invOut = {}
	for _, it in ipairs(bagList) do
		invOut[#invOut + 1] = {
			id = it.id,
			name = it.name,
			rarity = it.rarity,
			group = it.group,
			qty = it.qty,
			kind = it.kind,
			iconId = it.iconId,
			tier = it.tier,
		}
	end

	local recentRewards = {}
	for i = 1, math.min(#Hub.Rewards, 500) do
		local r = Hub.Rewards[i]
		recentRewards[#recentRewards + 1] = {
			t = r.t,
			ts = r.ts,
			kind = r.kind,
			id = r.id,
			name = r.name,
			rarity = r.rarity,
			qty = r.qty,
			src = r.src,
			iconId = r.iconId,
			tier = r.tier,
			runId = r.runId,
			stageName = r.stageName,
			stageWorld = r.stageWorld,
			stageMap = r.stageMap,
			stageDifficulty = r.stageDifficulty,
			stageGamemode = r.stageGamemode,
			stageWaves = r.stageWaves,
			stageTimer = r.stageTimer,
			stageImageId = r.stageImageId,
		}
	end

	local st = Hub.Stage or { inLobby = true, name = "ล็อบบี้" }
	local stats = Hub.CurrentStats or {}
	local eventResOut = {}
	local hasEventRes = false
	if type(stats._res) == "table" then
		for rk, rv in pairs(stats._res) do
			if type(rv) == "number" and rv > 0 then
				eventResOut[tostring(rk)] = math.floor(rv)
				hasEventRes = true
			end
		end
	end

	-- นับไอเทมสาย Reroll ครบทุกแบบ (Trait Reroll Token, Star Remnant, Star Remnant Limited, Broken Star, Cursed Token, Stat Cube, Perfect Stat Cube)
	local traitTokens = safeNum(stats.trait_reroll_tokens)
	local curseTokens = safeNum(stats.curse_reroll_tokens)
	local starRemnants, starRemnantsLimited, brokenStars = 0, 0, 0
	local statCubes, perfectStatCubes = 0, 0
	local bagTraitTokens, bagCurseTokens = 0, 0
	for _, it in ipairs(bagList) do
		local q = safeNum(it.qty)
		if q > 0 and it.kind ~= "unit" then
			local idLow = tostring(it.id or ""):lower()
			local hay = (idLow .. " " .. tostring(it.name or "")):lower()
			if idLow == "star_remnant_limited" or ((hay:find("star_remnant", 1, true) or hay:find("star remnant", 1, true)) and hay:find("limited", 1, true)) then
				starRemnantsLimited = starRemnantsLimited + q
			elseif idLow == "star_remnant" or hay:find("star_remnant", 1, true) or hay:find("star remnant", 1, true) or hay == "remnant" then
				starRemnants = starRemnants + q
			elseif idLow:find("broken_star", 1, true) or hay:find("broken star", 1, true) then
				brokenStars = brokenStars + q
			elseif idLow == "reroll_stat_specific" or (hay:find("perfect", 1, true) and (hay:find("stat_cube", 1, true) or hay:find("stat cube", 1, true) or hay:find("cube", 1, true))) then
				perfectStatCubes = perfectStatCubes + q
			elseif idLow == "reroll_stat_all" or hay:find("stat_cube", 1, true) or hay:find("stat cube", 1, true) or hay:find("stat_reroll", 1, true) then
				statCubes = statCubes + q
			elseif hay:find("trait_reroll", 1, true) or hay:find("trait reroll", 1, true) or hay:find("reroll_token", 1, true) or hay:find("reroll token", 1, true) then
				bagTraitTokens = bagTraitTokens + q
				if not Hub.CurrencyIcons.traitReroll and it.img then
					Hub.CurrencyIcons.traitReroll = it.img
				end
			elseif idLow:find("sukuna_finger", 1, true) or hay:find("curse_reroll", 1, true) or hay:find("curse reroll", 1, true) or hay:find("curse_token", 1, true) or hay:find("curse token", 1, true) or hay:find("cursed token", 1, true) then
				bagCurseTokens = bagCurseTokens + q
			end
		end
	end
	if traitTokens <= 0 and bagTraitTokens > 0 then traitTokens = bagTraitTokens end
	if bagCurseTokens > curseTokens then curseTokens = bagCurseTokens end
	if not Hub.CurrencyIcons.traitReroll and RES_ICON._Trait then
		Hub.CurrencyIcons.traitReroll = RES_ICON._Trait
	end

	local goldVal = safeNum(stats.gold_amount)
	local gemsVal = safeNum(stats.gem_amount)
	local levelVal = (Hub.PlayerLevel and Hub.PlayerLevel > 0) and Hub.PlayerLevel or nil
	local bagLoaded = (#invOut > 0)
	local teamLoaded = (#teamOut > 0)
	local statsLoaded = (goldVal > 0 or gemsVal > 0 or (levelVal ~= nil and levelVal > 0) or safeNum(stats.summer_pearls) > 0 or safeNum(stats.halloween_candies) > 0 or traitTokens > 0 or curseTokens > 0 or safeNum(stats.player_xp) > 0)
	local dataReady = statsLoaded or bagLoaded or teamLoaded

	local payload = {
		syncKey = SYNC_KEY,
		username = LP.Name,
		displayName = LP.DisplayName,
		userId = LP.UserId,
		gold = goldVal,
		gems = gemsVal,
		level = levelVal,
		currencyIcons = {
			gold = extractAssetId(Hub.CurrencyIcons.gold),
			gems = extractAssetId(Hub.CurrencyIcons.gems),
			summerPearls = extractAssetId(Hub.CurrencyIcons.summerPearls),
			halloweenCandies = extractAssetId(Hub.CurrencyIcons.halloweenCandies),
			traitReroll = extractAssetId(Hub.CurrencyIcons.traitReroll),
		},
		extraStats = {
			playerXp = safeNum(stats.player_xp),
			resource = safeNum(stats.resource),
			summerPearls = safeNum(stats.summer_pearls),
			halloweenCandies = safeNum(stats.halloween_candies),
			trophies = safeNum(stats.trophies),
			rebirthTokens = safeNum(stats.rebirth_tokens),
			behelitXp = safeNum(stats.behelit_xp),
			curseTokens = curseTokens,
			traitTokens = traitTokens,
			starRemnants = starRemnants,
			starRemnantsLimited = starRemnantsLimited,
			brokenStars = brokenStars,
			statCubes = statCubes,
			perfectStatCubes = perfectStatCubes,
			eventResources = hasEventRes and eventResOut or nil,
		},
		currentStage = {
			inLobby = st.inLobby == true,
			name = tostring(st.name or "ล็อบบี้"),
			id = st.id,
			world = st.world,
			map = st.map,
			gamemode = st.gamemode,
			difficulty = st.difficulty,
			locationName = st.locationName,
			boss = st.boss,
			wave = safeNum(st.wave),
			isLastWave = st.isLastWave == true,
			enemiesLeft = st.enemiesLeft,
			bossLeft = st.bossLeft,
			mapImageId = st.mapImageId,
		},
		equipped = teamOut,
		inventory = invOut,
		rewards = recentRewards,
		uniqueCount = uTotal,
		normalKindCount = nKinds,
		ownedUnitsCount = ownedUnitsCount,
		dataReady = dataReady,
		bagLoaded = bagLoaded,
		teamLoaded = teamLoaded,
		disconnected = Hub.Disconnected == true,
		disconnectInfo = Hub.DisconnectInfo,
		scriptVersion = SCRIPT_VERSION,
		syncIntervalSec = AUTO_SYNC_SEC,
	}

	return HttpService:JSONEncode(payload), #teamOut, #invOut, stageSig(st)
end

function Hub.CopyForWeb()
	local ok, json, teamCount, invCount = pcall(buildPayloadJson)
	if not ok then
		Hub.SyncStatus = "สร้างข้อมูลล้มเหลว: " .. tostring(json):sub(1, 50)
		pcall(Hub.Render)
		return
	end
	local packet = "AAVAULT_SYNC::" .. json
	local didClip = copyClip and pcall(copyClip, packet) or false
	local fileName = "AAVault_" .. LP.Name .. ".json"
	if saveFile then pcall(saveFile, fileName, json) end
	if didClip then
		Hub.SyncStatus = "คัดลอกแล้ว (" .. teamCount .. " ตัว, " .. invCount .. " รายการ) — กด Ctrl+V บนเว็บได้เลย"
		pcall(function() Hub.Toast("info", "คัดลอกข้อมูลเข้าเว็บแล้ว", "กด Ctrl+V บนหน้าเว็บ AA Vault ได้เลย", Color3.fromRGB(255, 190, 80), Hub.Stage.mapImg) end)
	elseif saveFile then
		Hub.SyncStatus = "บันทึกไฟล์ workspace/" .. fileName .. " แล้ว"
	else
		Hub.SyncStatus = "ตัวรันไม่รองรับ setclipboard / writefile"
	end
	pcall(Hub.Render)
end

function Hub.SyncToWeb(force, reason)
	if not Hub.Running or not Hub.Flags.WebSync then return end
	local isDisconnect = (reason == "disconnected")
	if Hub.Disconnected and not isDisconnect then return end
	if Hub.HttpBlocked and not force then return end
	if not httpRequest then
		Hub.SyncStatus = "ตัวรันไม่รองรับ HTTP — กดปุ่ม 'คัดลอกเข้าเว็บ'"
		if not Hub.FailNotified then
			Hub.FailNotified = true
			pcall(function() Hub.Toast("info", "ตัวรันไม่รองรับ request()", "กดปุ่ม 'คัดลอกเข้าเว็บ' ในหน้าต่างแทน", Color3.fromRGB(180, 110, 255), nil) end)
		end
		pcall(Hub.Render)
		return
	end
	local isUrgent = (reason == "stage_clear" or reason == "game_finished" or reason == "teleport_flush" or reason == "pending_flush" or isDisconnect)
	-- เหตุการณ์ด่วน (จบด่าน / กำลังย้ายด่าน / หลุดเกม) ยิงทันทีไม่รอ SyncInFlight กันพลาดตอนกดเปลี่ยนด่านไว
	if not isUrgent and Hub.SyncInFlight and (os.clock() - Hub.SyncStartedAt) < 20 then
		return
	end
	if not force and not isUrgent and (os.clock() - Hub.LastSync) < AUTO_SYNC_SEC then return end

	if not isUrgent then
		Hub.SyncInFlight = true
		Hub.SyncStartedAt = os.clock()
		if Hub.UpdateHud then pcall(Hub.UpdateHud) end
	end
	Hub.LastSync = os.clock()
	local queueSeqAtBuild = Hub.PendingQueueSeq

	-- เตรียม JSON ทันทีตั้งแต่ตอนนี้ (กันข้อมูลหล่นถ้าผู้เล่นกดเปลี่ยนด่าน/รีเพลย์ต่อทันที)
	local buildOk, prebuiltJson, _tc, _ic, stageSigAtBuild = pcall(buildPayloadJson)
	if not buildOk then
		if not isUrgent then Hub.SyncInFlight = false end
		Hub.SyncStatus = "Err: " .. tostring(prebuiltJson):gsub("[%c]+", " "):sub(1, 44)
		pcall(Hub.Render)
		return
	end

	task.spawn(function()
		local maxAttempts = (isUrgent and not isDisconnect) and 3 or 1
		local delivered = false
		local lastCode = 0
		local lastBody = ""
		local lastErr = nil

		for attempt = 1, maxAttempts do
			if not Hub.Running then break end
			if attempt > 1 then
				task.wait(attempt == 2 and 1.4 or 3.0)
				if not Hub.Running then break end
			end
			local ok, err = pcall(function()
				local json = prebuiltJson
				if attempt == 1 and saveFile then pcall(saveFile, "AAVault_" .. LP.Name .. ".json", json) end
				local res = httpRequest({
					Url = WEB_URL,
					Method = "POST",
					Headers = {
						["Content-Type"] = "application/json",
						["Accept"] = "application/json",
					},
					Body = json,
				})
				local rawCode = res and (res.StatusCode or res.status_code or res.Status or res.status)
				lastCode = tonumber(rawCode) or 0
				lastBody = res and tostring(res.Body or res.body or "") or ""
				local successFlag = res and (res.Success == true or res.success == true)
				local bodyOk = lastBody:find('"ok"') ~= nil
				if (lastCode >= 200 and lastCode < 300 and bodyOk) or (successFlag and bodyOk) then
					delivered = true
				end
			end)
			if not ok then
				lastErr = err
			end
			if delivered then break end
			if lastCode == 302 or lastCode == 401 or lastCode == 403 or lastBody:find("cookie_check") or lastBody:find("accounts.google.com") then
				break
			end
		end

		if delivered then
			Hub.SyncOk = true
			Hub.HttpBlocked = false
			Hub.FailStreak = 0
			Hub.FailNotified = false
			Hub.SyncCount = Hub.SyncCount + 1
			if stageSigAtBuild then
				Hub.LastSyncedStageSig = stageSigAtBuild
			end
			if Hub.PendingQueueSeq == queueSeqAtBuild then
				Hub.UnsentRewards = false
				clearPendingRunsQueue()
			end
			if isDisconnect then
				local errCodeStr = Hub.DisconnectInfo and Hub.DisconnectInfo.errorCode
				Hub.SyncStatus = "แจ้งหลุดเกมแล้ว (" .. (errCodeStr and ("Code " .. tostring(errCodeStr)) or "ออฟไลน์") .. ") • " .. clock()
			else
				local latestVer = SCRIPT_VERSION
				local decOk, decoded = pcall(function() return HttpService:JSONDecode(lastBody) end)
				if decOk and type(decoded) == "table" and type(decoded.latestScriptVersion) == "string" and decoded.latestScriptVersion ~= "" then
					latestVer = decoded.latestScriptVersion
				end
				Hub.LatestVersion = latestVer
				if latestVer ~= SCRIPT_VERSION then
					Hub.SyncStatus = "ออนไลน์ (v" .. SCRIPT_VERSION .. " เก่ากว่า v" .. latestVer .. ") • " .. clock()
					if not Hub.UpdateNotified then
						Hub.UpdateNotified = true
						pcall(function() Hub.Toast("info", "มีสคริปต์ใหม่ v" .. latestVer, "รันคำสั่ง 1 บรรทัดใหม่ได้เลย", Color3.fromRGB(255, 100, 165), nil) end)
					end
				else
					Hub.SyncStatus = "ออนไลน์ • เช็คทุก " .. AUTO_SYNC_SEC .. " วิ (#" .. Hub.SyncCount .. " • " .. clock() .. ")"
				end
			end
		elseif lastCode == 302 or lastCode == 401 or lastCode == 403 or lastBody:find("cookie_check") or lastBody:find("accounts.google.com") then
			Hub.SyncOk = false
			Hub.HttpBlocked = true
			Hub.SyncStatus = "ติดล็อก Preview/Auth (HTTP " .. tostring(lastCode) .. ") — ใช้ลิงก์ Vercel จริง"
			pcall(function() Hub.Toast("info", "ติดล็อก Preview (HTTP " .. tostring(lastCode) .. ")", "ใช้ลิงก์ Vercel จริงหรือกดปุ่มคัดลอก", Color3.fromRGB(180, 110, 255), nil) end)
		else
			Hub.SyncOk = false
			Hub.FailStreak = Hub.FailStreak + 1
			if isUrgent and not isDisconnect then
				Hub.UnsentRewards = true
			end
			if lastErr and lastCode == 0 then
				Hub.SyncStatus = "Err: " .. tostring(lastErr):gsub("[%c]+", " "):sub(1, 44)
			else
				local serverErr = nil
				local decOk, decoded = pcall(function() return HttpService:JSONDecode(lastBody) end)
				if decOk and type(decoded) == "table" and type(decoded.error) == "string" and decoded.error ~= "" then
					serverErr = decoded.error
				end
				local isQuotaOrServer = lastCode >= 500 or lastCode == 429 or lastBody:find("Error 1101") ~= nil
				local toastSub = serverErr and serverErr:sub(1, 70)
					or (isQuotaOrServer and "เซิร์ฟเวอร์ขัดข้อง — เช็คฐานข้อมูล (Supabase / Upstash) บน Vercel" or "เช็ค URL หรือกดปุ่มคัดลอกเข้าเว็บ")
				Hub.SyncStatus = "HTTP " .. tostring(lastCode) .. " • ลองใหม่อัตโนมัติ"
				if not Hub.FailNotified then
					Hub.FailNotified = true
					pcall(function() Hub.Toast("info", "ส่งเข้าเว็บไม่สำเร็จ HTTP " .. tostring(lastCode), toastSub, Color3.fromRGB(255, 120, 90), nil) end)
				end
			end
		end
		if not isUrgent then Hub.SyncInFlight = false end
		if Hub.UpdateHud then pcall(Hub.UpdateHud) end
		pcall(Hub.Render)
	end)
end

------------------------------------------------------------------
-- 4) REAL-EVENT REWARD CAPTURE (2K v10 — เลิกเดา diff, อ่านจาก event จริง 100%)
--    game_finished / show_unit_and_item_rewards / show_drop_message / show_drop_message_custom
------------------------------------------------------------------
local function prettyKey(k)
	local s = tostring(k):gsub("^_resource", ""):gsub("_", " "):match("^%s*(.-)%s*$") or tostring(k)
	if s == "" then s = tostring(k) end
	s = s:gsub("(%a)([%w]*)", function(a, b) return a:upper() .. b end)
	return s
end

local function isSummerStage(stageName, stageId, stageWorld)
	local hay = (tostring(stageName or "") .. " " .. tostring(stageId or "") .. " " .. tostring(stageWorld or "")):lower()
	return hay:find("summer", 1, true) ~= nil or hay:find("pearl", 1, true) ~= nil
end

local function mapCurrencyMeta(rawKey, stageName, stageId, stageWorld)
	local raw = tostring(rawKey or "")
	local lk = raw:lower():gsub("[^a-z0-9]", "")
	if lk:find("gold", 1, true) then
		return "gold", "Gold", "Legendary", Hub.CurrencyIcons.gold or resolveCurrencyIcon("gold")
	end
	if lk:find("gem", 1, true) then
		return "gems", "Gems", "Rare", Hub.CurrencyIcons.gems or resolveCurrencyIcon("gems")
	end
	if lk:find("xp", 1, true) and not lk:find("behelit", 1, true) then
		return "player_xp", "XP", "Epic", RES_ICON.Jewels or resolveCurrencyIcon("xp")
	end
	if lk:find("troph", 1, true) then
		return "trophies", "Trophies", "Mythic", RES_ICON.HolidayStars or resolveCurrencyIcon("trophies")
	end
	if lk:find("pearl", 1, true) or lk:find("summer", 1, true)
		or ((lk == "resource" or lk == "event" or lk == "") and isSummerStage(stageName, stageId, stageWorld)) then
		local ic = resolveCurrencyIcon("summer_pearls")
		if ic then Hub.CurrencyIcons.summerPearls = ic end
		return "summer_pearls", "Summer Pearls", "Mythic", ic
	end
	if lk:find("halloween", 1, true) or lk:find("cand", 1, true) then
		local ic = resolveCurrencyIcon("halloween_candies")
		if ic then Hub.CurrencyIcons.halloweenCandies = ic end
		return "halloween_candies", "Halloween Candies", "Mythic", ic
	end
	if lk:find("rebirth", 1, true) then
		return "rebirth_tokens", "Rebirth Token", "Secret", RES_ICON._Trait or resolveCurrencyIcon(raw)
	end
	if lk:find("trait", 1, true) then
		return "trait_tokens", "Trait Token", "Epic", RES_ICON._Trait or resolveCurrencyIcon(raw)
	end
	if lk:find("curse", 1, true) then
		return "curse_tokens", "Curse Token", "Epic", RES_ICON._Trait or resolveCurrencyIcon(raw)
	end
	if lk:find("behelit", 1, true) then
		return "behelit_xp", "Behelit XP", "Mythic", resolveCurrencyIcon(raw)
	end
	return raw, prettyKey(raw), "Mythic", RES_ICON[raw] or resolveCurrencyIcon(raw)
end

-- 2K v10: ดึงค่าตัวเลขรางวัลจริงจากตาราง payload ของ game_finished (กรองค่า XP สะสมของยูนิต/ไอดี/แบทเทิลพาสออก)
local NUMTAGS = { "gold", "gem", "troph", "xp", "resource", "token", "pearl", "cand", "halloween", "star", "point", "currency", "summer", "coin", "shard", "ore" }
local STAT_SKIP = {
	stats = true, waves_completed = true, time_taken = true, total_damage = true,
	damage = true, kills = true, takedowns = true, wave = true,
	units = true, unit_xp = true, unit_levels = true, unit_gains = true, unit_progress = true,
	equipped = true, equipped_units = true, team = true, loadout = true,
	battlepass = true, bp = true, bp_xp = true, battlepass_xp = true, pass_xp = true,
	progress = true, level_progress = true, xp_bar = true, player_progress = true,
	old_xp = true, new_xp = true, total_xp = true, current_xp = true, max_xp = true,
	prev_xp = true, next_xp = true, before_xp = true, after_xp = true,
	required_xp = true, needed_xp = true, start_xp = true, end_xp = true,
	level = true, old_level = true, new_level = true, player_level = true, max_level = true,
	stars = true, rating = true, score = true, dps = true, place_count = true,
	best_time = true, fastest_time = true, high_score = true,
}
local BAD_CONTAINER_SUBS = { "unit", "battlepass", "progress", "stat", "damage", "kill", "equip", "team", "level", "leaderboard", "history", "record", "before", "after", "old", "new" }
local CUMULATIVE_XP_SUBS = { "total", "current", "old", "new", "max", "before", "after", "prev", "next", "req", "need", "start", "end", "unit", "bp", "pass", "bar", "cumul", "lifetime", "all" }
local REWARD_MAP_NAMES = {
	rewards = true, reward = true, currencies = true, currency_rewards = true,
	resources = true, drops = true, event_rewards = true, stage_rewards = true,
	clear_rewards = true, bonus_rewards = true, player_rewards = true, extra_rewards = true, loot = true,
}

local function isBadContainerKey(kl)
	if STAT_SKIP[kl] then return true end
	if string.find(kl, "reward", 1, true)
		or string.find(kl, "resource", 1, true)
		or string.find(kl, "pearl", 1, true)
		or string.find(kl, "currency", 1, true)
		or string.find(kl, "drop", 1, true)
		or string.find(kl, "loot", 1, true)
		or string.find(kl, "summer", 1, true)
		or string.find(kl, "event", 1, true)
		or string.find(kl, "bonus", 1, true) then
		return false
	end
	for _, sub in ipairs(BAD_CONTAINER_SUBS) do
		if string.find(kl, sub, 1, true) then return true end
	end
	return false
end

local function isCumulativeXpKey(kl, parentKl)
	if not string.find(kl, "xp", 1, true) and not string.find(kl, "exp", 1, true) then
		return false
	end
	for _, sub in ipairs(CUMULATIVE_XP_SUBS) do
		if string.find(kl, sub, 1, true) then return true end
	end
	if type(parentKl) == "string" and parentKl ~= "" then
		if string.find(parentKl, "unit", 1, true)
			or string.find(parentKl, "bp", 1, true)
			or string.find(parentKl, "pass", 1, true)
			or string.find(parentKl, "bar", 1, true)
			or string.find(parentKl, "progress", 1, true)
			or string.find(parentKl, "level", 1, true)
			or string.find(parentKl, "player", 1, true) then
			return true
		end
	end
	return false
end

local function matchesNumTag(kl)
	for _, tag in ipairs(NUMTAGS) do
		if string.find(kl, tag, 1, true) then return true end
	end
	return false
end

local function extractNums(t, out, seen, depth, budget, parentKey)
	if type(t) ~= "table" or depth > 4 then return end
	local parentKl = type(parentKey) == "string" and parentKey:lower() or ""
	for k, v in pairs(t) do
		budget.n = budget.n + 1
		if budget.n > 900 then return end
		if type(k) == "string" then
			local kl = k:lower()
			if not STAT_SKIP[kl] then
				if type(v) == "number" then
					if v > 0 and not Items[k] and not Units[k] and not isCumulativeXpKey(kl, parentKl) then
						if matchesNumTag(kl) or REWARD_MAP_NAMES[parentKl] then
							if not seen[k] then
								seen[k] = true
								out[#out + 1] = { key = k, val = math.floor(v), parent = parentKey }
							end
						end
					end
				elseif type(v) == "table" and not isBadContainerKey(kl) then
					local isMap, cnt = true, 0
					for k2, v2 in pairs(v) do
						cnt = cnt + 1
						if type(k2) ~= "string" or type(v2) ~= "number" then isMap = false; break end
					end
					if isMap and cnt > 0 then
						local allowAnyMapKey = REWARD_MAP_NAMES[kl] == true
						for k2, v2 in pairs(v) do
							local k2l = k2:lower()
							if v2 > 0 and not seen[k2] and not STAT_SKIP[k2l] and not Items[k2] and not Units[k2] and not isCumulativeXpKey(k2l, kl) then
								if allowAnyMapKey or matchesNumTag(k2l) then
									seen[k2] = true
									out[#out + 1] = { key = k2, val = math.floor(v2), parent = k }
								end
							end
						end
					else
						extractNums(v, out, seen, depth + 1, budget, k)
					end
				end
			end
		end
	end
end

-- 2K v10: ดึง item id + จำนวน + Tier จากอากิวเมนต์ event แบบไม่ต้องเดาลำดับ (ป้องกันนับซ้ำ 2 เท่า)
local function idsFromPacked(packed)
	local found = {}
	local function add(id, n, tier)
		if type(id) ~= "string" or not Items[id] then return end
		local qty = math.max(1, math.floor(tonumber(n) or 1))
		local t = tier or extractItemTier(nil, id)
		for _, f in ipairs(found) do
			if f.id == id and f.tier == t then
				f.n = f.n + qty
				return
			end
		end
		found[#found + 1] = { id = id, n = qty, tier = t }
	end
	local function rec(v, depth)
		if depth > 3 then return end
		local tv = type(v)
		if tv == "string" then
			add(v, 1, nil)
		elseif tv == "number" then
			if depth == 0 and #found > 0 and v > 0 then found[#found].n = math.floor(v) end
		elseif tv == "table" then
			local id = rawget(v, "item_id") or rawget(v, "id")
			if type(id) == "string" and Items[id] then
				add(id, rawget(v, "amount") or rawget(v, "quantity") or rawget(v, "qty") or 1, extractItemTier(v, id))
				return
			end
			for k, val in pairs(v) do
				if type(k) == "string" and Items[k] and type(val) == "number" and val > 0 then
					add(k, val, nil)
				elseif type(val) == "table" or type(val) == "string" then
					rec(val, depth + 1)
				end
			end
		end
	end
	if type(packed) == "table" then
		local count = tonumber(packed.n) or #packed
		if count > 0 then
			for i = 1, count do rec(packed[i], 0) end
		else
			rec(packed, 0)
		end
	end
	return found
end

-- 2K v10: ดึงยูนิตที่ได้รับจริงจากอากิวเมนต์ event (ป้องกันนับซ้ำ 2 เท่า)
local function unitsFromPacked(packed)
	local found = {}
	local function addUnit(uid, n)
		if type(uid) ~= "string" or not Units[uid] then return end
		local qty = math.max(1, math.floor(tonumber(n) or 1))
		for _, f in ipairs(found) do
			if f.id == uid then f.n = f.n + qty; return end
		end
		found[#found + 1] = { id = uid, n = qty }
	end
	local function rec(v, depth)
		if depth > 3 or type(v) ~= "table" then return end
		local uid = rawget(v, "unit_id")
		if type(uid) == "string" and Units[uid] then
			addUnit(uid, rawget(v, "amount") or rawget(v, "quantity") or 1)
			return
		end
		for k, val in pairs(v) do
			if type(k) == "string" and Units[k] then
				addUnit(k, (type(val) == "number" and val > 0) and val or 1)
			elseif type(val) == "table" then
				rec(val, depth + 1)
			elseif type(val) == "string" and Units[val] then
				addUnit(val, 1)
			end
		end
	end
	rec(packed, 0)
	return found
end

-- คำนวณยอดรวมของดรอปทั้งหมดโดยไม่ตัดจำนวนรอบ
local function recomputeHubTotals()
	Hub.Totals = {}
	for _, rw in ipairs(Hub.Rewards) do
		local tk = tostring(rw.kind) .. "|" .. tostring(rw.id) .. "|" .. tostring(rw.tier or "")
		Hub.Totals[tk] = (Hub.Totals[tk] or 0) + (tonumber(rw.qty) or 0)
	end
end

local function uploadBundleAssetsAsync(st, stageName, bundle)
	if not httpRequest or Hub.HttpBlocked then return end
	local stageImgCopy = st and st.mapImg or nil
	local stageIdCopy = st and st.mapImageId or nil
	local stageLblCopy = stageName or (st and st.map) or nil
	local bundleCopy = {}
	for _, b in ipairs(bundle) do
		bundleCopy[#bundleCopy + 1] = { img = b.img, iconId = b.iconId, kind = b.kind, name = b.name, id = b.id }
	end
	task.spawn(function()
		if stageImgCopy and stageIdCopy and not Hub.UploadedAssets[stageIdCopy] then
			Hub.UploadTried[stageIdCopy] = nil
			pcall(Hub.UploadGameAsset, stageImgCopy, "stage", stageLblCopy, 160, false)
		end
		local uploadedThisClear = 0
		for _, b in ipairs(bundleCopy) do
			if b.img and b.iconId and not Hub.UploadedAssets[b.iconId] and uploadedThisClear < 10 then
				Hub.UploadTried[b.iconId] = nil
				local okUp = pcall(Hub.UploadGameAsset, b.img, b.kind or "item", b.name or b.id, 72, true)
				if okUp then uploadedThisClear = uploadedThisClear + 1 end
			end
		end
	end)
end

local function pushRaw(tag, data)
	Hub.Raw[#Hub.Raw + 1] = { tag = tag, t = clock(), data = data }
	while #Hub.Raw > 12 do table.remove(Hub.Raw, 1) end
end

local function bufferEventDrop(kind, id, name, rarity, qty, img, tier)
	local q = math.floor(tonumber(qty) or 0)
	if q <= 0 then return end
	local cleanTier = tier or (kind == "item" and extractItemTier(nil, id) or nil)
	local k = kind .. "|" .. tostring(id) .. "|" .. tostring(cleanTier or "")
	local cur = Hub.PendingDrops[k]
	if cur then
		cur.qty = cur.qty + q
		if not cur.img and img then cur.img = img; cur.iconId = extractAssetId(img) end
	else
		Hub.PendingDrops[k] = {
			kind = kind,
			id = tostring(id),
			name = tostring(name),
			rarity = rarity or "Common",
			qty = q,
			tier = cleanTier,
			img = img,
			iconId = extractAssetId(img),
		}
	end
end

local function isCurrentlyInLobby(st)
	st = st or Hub.Stage
	if type(st) ~= "table" then return true end
	if st.inLobby == true then return true end
	local nm = tostring(st.name or "")
	local wd = tostring(st.world or ""):lower()
	local mp = tostring(st.map or ""):lower()
	return nm == "" or nm == "?" or nm == "ล็อบบี้" or nm:lower() == "lobby" or wd == "lobby" or mp == "lobby"
end

local function onRealItemOrDropEvent(tag, packed)
	pushRaw(tag, packed)
	local items = idsFromPacked(packed)
	local units = unitsFromPacked(packed)
	if #items == 0 and #units == 0 then return end

	local extracted = {}
	for _, it in ipairs(items) do
		local img = itemImg(it.id)
		extracted[#extracted + 1] = {
			kind = "item",
			id = it.id,
			name = iName(it.id),
			rarity = iRarity(it.id),
			qty = it.n,
			tier = it.tier,
			img = img,
			iconId = extractAssetId(img),
		}
	end
	for _, u in ipairs(units) do
		extracted[#extracted + 1] = {
			kind = "unit",
			id = u.id,
			name = uName(u.id),
			rarity = uRarity(u.id),
			qty = u.n,
			tier = nil,
			img = nil,
			iconId = nil,
		}
	end

	-- หากเพิ่งจบด่านไม่เกิน 10 วินาที ให้แนบเข้า run ล่าสุดทันทีแล้วซิงค์ขึ้นเว็บเลย (กัน event ของรางวัลตามหลัง game_finished)
	if Hub.LastFinishRunId and (os.clock() - Hub.LastFinishAt) <= 10 and Hub.LastFinishMeta then
		local meta = Hub.LastFinishMeta
		local addedAny = false
		local queuedEntries = {}
		for _, b in ipairs(extracted) do
			local merged = false
			for _, rw in ipairs(Hub.Rewards) do
				if rw.runId == Hub.LastFinishRunId and rw.kind == b.kind and rw.id == b.id and rw.tier == b.tier then
					rw.qty = math.max(rw.qty, b.qty)
					merged = true
					break
				end
			end
			if not merged then
				addedAny = true
				local newRow = {
					t = meta.t,
					ts = meta.ts,
					kind = b.kind,
					id = b.id,
					name = b.name,
					rarity = b.rarity,
					qty = b.qty,
					src = "stage_clear",
					img = b.img,
					iconId = b.iconId,
					tier = b.tier,
					runId = Hub.LastFinishRunId,
					stageName = meta.stageName,
					stageWorld = meta.stageWorld,
					stageMap = meta.stageMap,
					stageDifficulty = meta.stageDifficulty,
					stageGamemode = meta.stageGamemode,
					stageWaves = meta.stageWaves,
					stageTimer = meta.stageTimer,
					stageImg = meta.stageImg,
					stageImageId = meta.stageImageId,
				}
				table.insert(Hub.Rewards, 1, newRow)
				queuedEntries[#queuedEntries + 1] = newRow
			end
		end
		if addedAny then
			recomputeHubTotals()
			Hub.UnsentRewards = true
			Hub.PendingQueueSeq = Hub.PendingQueueSeq + 1
			savePendingRunsQueue(queuedEntries)
			pcall(Hub.Render)
			Hub.SyncToWeb(true, "game_finished")
			uploadBundleAssetsAsync(Hub.Stage, meta.stageName, extracted)
		end
		return
	end

	-- ถ้าอยู่ในล็อบบี้ (เช่น เปิดแคปซูล/สุ่มสกิน/รับเควส) ไม่เก็บเข้าบัฟเฟอร์จบด่าน ป้องกันแจ้งเป็น "จบด่าน ล็อบบี้" ตอนย้ายเซิฟ
	if isCurrentlyInLobby(Hub.Stage) then return end

	-- ระหว่างด่าน: บัฟเฟอร์เงียบๆ รอรวมส่งทีเดียวตอน game_finished
	for _, b in ipairs(extracted) do
		bufferEventDrop(b.kind, b.id, b.name, b.rarity, b.qty, b.img, b.tier)
	end
end

local function onGameFinished(payload)
	Hub.LastFinish = payload
	pushRaw("game_finished", payload)
	if type(payload) ~= "table" then return end

	-- ทำงานทันทีแบบ 0 ดีเลย์ (ไม่รอ task.wait) กันพลาดแจ้งเตือนถ้าผู้เล่น/มาโครกดเปลี่ยนด่านหรือ Replay ทันที
	pcall(function()
		pcall(Hub.SnapStats)
		local st = Hub.Stage or {}

		local stageName = (type(payload.title) == "string" and payload.title ~= "" and payload.title)
			or (type(payload.level) == "string" and payload.level ~= "" and payload.level)
			or st.name or "Unknown Stage"
		if st.name and st.name ~= "ล็อบบี้" and st.name ~= "?" and (stageName == "Victory" or stageName == "Defeat" or stageName == "VICTORY" or stageName == "DEFEAT") then
			stageName = st.name
		end

		local win = payload.victory
		if win == nil and payload.win ~= nil then win = payload.win end
		if win == nil and payload.won ~= nil then win = payload.won end
		if win == nil and payload.title then
			local tl = string.lower(tostring(payload.title))
			win = not string.find(tl, "fail", 1, true)
				and not string.find(tl, "defeat", 1, true)
				and not string.find(tl, "lose", 1, true)
				and not string.find(tl, "lost", 1, true)
		end
		local resultTag = (win == false) and "DEFEAT" or "VICTORY"

		local pStats = type(payload.stats) == "table" and payload.stats or nil
		local stageWaves = (pStats and pStats.waves_completed and ("Wave " .. tostring(pStats.waves_completed)))
			or ((st.wave and st.wave > 0) and ("Wave " .. tostring(st.wave)) or nil)
		local stageTimer = nil
		if pStats and pStats.time_taken then
			local sec = math.floor(tonumber(pStats.time_taken) or 0)
			stageTimer = string.format("%02d:%02d", math.floor(sec / 60), sec % 60)
		end

		local bundle, seenKey = {}, {}
		local function addBundle(kind, id, name, rarity, qty, img, tier)
			local q = math.floor(tonumber(qty) or 0)
			if q <= 0 then return end
			local key = kind .. "|" .. tostring(id) .. "|" .. tostring(tier or "")
			if seenKey[key] then
				if id == "player_xp" then
					-- สำหรับ XP ใช้ค่าที่เล็กกว่าหากชนกัน (กันค่าสะสมมาทับ XP รอบนั้น)
					if q < seenKey[key].qty then seenKey[key].qty = q end
				elseif q > seenKey[key].qty then
					seenKey[key].qty = q
				end
				if not seenKey[key].img and img then
					seenKey[key].img = img
					seenKey[key].iconId = extractAssetId(img)
				end
				return
			end
			local entry = {
				kind = kind,
				id = tostring(id),
				name = tostring(name),
				rarity = rarity or "Common",
				qty = q,
				tier = tier,
				img = img,
				iconId = extractAssetId(img),
			}
			seenKey[key] = entry
			bundle[#bundle + 1] = entry
		end

		-- 1) รางวัลตัวเลขจริงจาก payload ของ game_finished (เน้นตาราง rewards/resources ก่อน แล้วสแกนส่วนอื่นแบบกรอง XP สะสมออก เพื่อไม่พลาด Summer Pearls)
		local rows, seenNum = {}, {}
		for _, rKey in ipairs({ "rewards", "reward", "resources", "currency_rewards", "currencies", "event_rewards", "drops" }) do
			if type(payload[rKey]) == "table" then
				extractNums(payload[rKey], rows, seenNum, 0, { n = 0 }, rKey)
			end
		end
		-- เช็คฟิลด์ตัวเลขระดับบนสุดของ payload ด้วย (เช่น payload.gold, payload.gems, payload.xp, payload.summer_pearls)
		for k, v in pairs(payload) do
			if type(k) == "string" and type(v) == "number" and v > 0 and not seenNum[k] and not Items[k] and not Units[k] then
				local kl = k:lower()
				if not STAT_SKIP[kl] and not isCumulativeXpKey(kl, "") and matchesNumTag(kl) then
					seenNum[k] = true
					rows[#rows + 1] = { key = k, val = math.floor(v), parent = "root" }
				end
			end
		end
		-- สแกนส่วนที่เหลือของ payload ด้วยตัวกรองเข้มงวดเพื่อให้ได้ Summer Pearls / Event Currency ครบโดยไม่ดึง XP สะสมติดมา
		extractNums(payload, rows, seenNum, 0, { n = 0 }, "")
		table.sort(rows, function(a, b) return a.val > b.val end)
		local curTotalXp = safeNum(Hub.Stats and Hub.Stats.player_xp)
		for _, r in ipairs(rows) do
			local cid, cname, crar, cimg = mapCurrencyMeta(r.key, stageName, st.id, st.world)
			-- ป้องกันค่า XP สะสมของไอดี/ยูนิตหลุดเข้ามาเป็นรางวัลจบด่าน (ปกติจบด่านได้ไม่เกินหลักหมื่น และต้องไม่เท่ากับ total player_xp สะสม)
			local isCumulativeXp = (cid == "player_xp") and (r.val > 100000 or (curTotalXp > 5000 and math.abs(r.val - curTotalXp) <= 5))
			if not isCumulativeXp then
				addBundle("currency", cid, cname, crar, r.val, cimg, nil)
			end
		end

		-- 2) ไอเทมและยูนิตที่แนบมาใน payload ของ game_finished (ถ้ามี)
		for _, it in ipairs(idsFromPacked(payload)) do
			addBundle("item", it.id, iName(it.id), iRarity(it.id), it.n, itemImg(it.id), it.tier)
		end
		for _, u in ipairs(unitsFromPacked(payload)) do
			addBundle("unit", u.id, uName(u.id), uRarity(u.id), u.n, nil, nil)
		end

		-- 3) รวมของรางวัลจริงจาก show_unit_and_item_rewards / show_drop_message / show_drop_message_custom ที่บัฟเฟอร์ไว้
		for _, pDrop in pairs(Hub.PendingDrops) do
			addBundle(pDrop.kind, pDrop.id, pDrop.name, pDrop.rarity, pDrop.qty, pDrop.img, pDrop.tier)
		end
		Hub.PendingDrops = {}

		-- สร้าง runId & LastFinishMeta ไว้ทันทีแม้ bundle ยังว่าง เพื่อให้ show_unit_and_item_rewards ที่ตามมาอีก 0.05 วิแนบเข้า run เดียวกันได้ทันที
		Hub.RunSeq = Hub.RunSeq + 1
		local runId = tostring(os.time()) .. "_" .. tostring(Hub.RunSeq)
		local nowClock = clock()
		local nowMs = os.time() * 1000
		local gamemodeLabel = st.gamemode and (resultTag .. " • " .. tostring(st.gamemode)) or resultTag

		Hub.LastFinishAt = os.clock()
		Hub.LastFinishRunId = runId
		Hub.LastFinishMeta = {
			t = nowClock,
			ts = nowMs,
			stageName = stageName,
			stageWorld = st.world,
			stageMap = st.map,
			stageDifficulty = st.difficulty,
			stageGamemode = gamemodeLabel,
			stageWaves = stageWaves,
			stageTimer = stageTimer,
			stageImg = st.mapImg,
			stageImageId = st.mapImageId,
		}

		if #bundle > 0 then
			local newRunRows = {}
			for idxItem = #bundle, 1, -1 do
				local b = bundle[idxItem]
				local row = {
					t = nowClock,
					ts = nowMs,
					kind = b.kind,
					id = b.id,
					name = b.name,
					rarity = b.rarity,
					qty = b.qty,
					src = "stage_clear",
					img = b.img,
					iconId = b.iconId,
					tier = b.tier,
					runId = runId,
					stageName = stageName,
					stageWorld = st.world,
					stageMap = st.map,
					stageDifficulty = st.difficulty,
					stageGamemode = gamemodeLabel,
					stageWaves = stageWaves,
					stageTimer = stageTimer,
					stageImg = st.mapImg,
					stageImageId = st.mapImageId,
				}
				table.insert(Hub.Rewards, 1, row)
				newRunRows[#newRunRows + 1] = row
			end
			recomputeHubTotals()
			-- บันทึกรันนี้ลงคิวไฟล์ทันที เผื่อมาโครกดเปลี่ยนด่าน/Teleport ตัดหน้า HTTP ก่อนเซิร์ฟเวอร์ตอบกลับ
			Hub.UnsentRewards = true
			Hub.PendingQueueSeq = Hub.PendingQueueSeq + 1
			savePendingRunsQueue(newRunRows)

			if Hub.Flags.Notify then
				local summaryParts = {}
				for i = 1, math.min(#bundle, 3) do
					local label = bundle[i].tier and (bundle[i].name .. " [" .. bundle[i].tier .. "]") or bundle[i].name
					summaryParts[#summaryParts + 1] = label .. " +" .. tostring(bundle[i].qty)
				end
				local subText = table.concat(summaryParts, " • ")
				if #bundle > 3 then subText = subText .. " (+" .. tostring(#bundle - 3) .. " อื่นๆ)" end
				local toastCol = (win == false) and Color3.fromRGB(255, 110, 120) or Color3.fromRGB(16, 245, 160)
				pcall(function()
					Hub.Toast("clear", resultTag .. " — " .. tostring(stageName), subText, toastCol, st.mapImg)
				end)
			end

			Hub.Tab = "reward"
			pcall(Hub.Render)

			-- ส่งสรุปจบด่านขึ้นเว็บทันที (0 ดีเลย์ + ลองซ้ำอัตโนมัติ 3 ครั้งถ้าติดขัด)
			Hub.SyncToWeb(true, "game_finished")
			uploadBundleAssetsAsync(st, stageName, bundle)
		end
	end)
end

-- ติดตามสถานะย้ายเซิร์ฟเวอร์ (OnTeleport): ป้องกันแจ้งหลุดเกมปลอมระหว่างกำลัง Teleport + Flush ของดรอปที่ค้างอยู่
pcall(function()
	conn(LP.OnTeleport:Connect(function(state)
		if state == Enum.TeleportState.RequestedFromServer
			or state == Enum.TeleportState.Started
			or state == Enum.TeleportState.WaitingForServer
			or state == Enum.TeleportState.InProgress then
			Hub.Teleporting = true
			Hub.TeleportStartedAt = os.clock()
			Hub.TeleportGraceUntil = os.clock() + 35
			-- ยกเลิกการยืนยันหลุดเกมที่กำลังรออยู่ เพราะเป็นการย้ายเซิร์ฟเวอร์ปกติ
			Hub.PendingDisconnectKey = nil
			Hub.PendingDisconnectToken = Hub.PendingDisconnectToken + 1

			local st = Hub.Stage or {}
			if isCurrentlyInLobby(st) then
				Hub.PendingDrops = {}
				if Hub.UnsentRewards then Hub.SyncToWeb(true, "pending_flush") end
				return
			end
			if Hub.LastFinishAt and (os.clock() - Hub.LastFinishAt) <= 15 then
				Hub.PendingDrops = {}
				if Hub.UnsentRewards then Hub.SyncToWeb(true, "pending_flush") end
				return
			end
			if next(Hub.PendingDrops) ~= nil then
				Hub.RunSeq = Hub.RunSeq + 1
				local runId = tostring(os.time()) .. "_" .. tostring(Hub.RunSeq)
				local nowClock = clock()
				local nowMs = os.time() * 1000
				local flushRows = {}
				for _, pDrop in pairs(Hub.PendingDrops) do
					local row = {
						t = nowClock,
						ts = nowMs,
						kind = pDrop.kind,
						id = pDrop.id,
						name = pDrop.name,
						rarity = pDrop.rarity,
						qty = pDrop.qty,
						src = "stage_clear",
						img = pDrop.img,
						iconId = pDrop.iconId,
						tier = pDrop.tier,
						runId = runId,
						stageName = st.name or "Unknown Stage",
						stageWorld = st.world,
						stageMap = st.map,
						stageDifficulty = st.difficulty,
						stageGamemode = st.gamemode,
						stageWaves = (st.wave and st.wave > 0) and ("Wave " .. tostring(st.wave)) or nil,
						stageImg = st.mapImg,
						stageImageId = st.mapImageId,
					}
					table.insert(Hub.Rewards, 1, row)
					flushRows[#flushRows + 1] = row
				end
				Hub.PendingDrops = {}
				recomputeHubTotals()
				Hub.UnsentRewards = true
				Hub.PendingQueueSeq = Hub.PendingQueueSeq + 1
				savePendingRunsQueue(flushRows)
				Hub.SyncToWeb(true, "teleport_flush")
			elseif Hub.UnsentRewards then
				Hub.SyncToWeb(true, "pending_flush")
			end
		elseif state == Enum.TeleportState.Failed then
			Hub.Teleporting = false
			Hub.TeleportGraceUntil = os.clock() + 8
			Hub.PendingDisconnectKey = nil
			Hub.PendingDisconnectToken = Hub.PendingDisconnectToken + 1
		end
	end))
end)

pcall(function()
	if TeleportService and TeleportService.TeleportInitFailed then
		conn(TeleportService.TeleportInitFailed:Connect(function()
			Hub.Teleporting = false
			Hub.TeleportGraceUntil = os.clock() + 8
			Hub.PendingDisconnectKey = nil
			Hub.PendingDisconnectToken = Hub.PendingDisconnectToken + 1
		end))
	end
end)

------------------------------------------------------------------
-- 4.5) DISCONNECT / ERROR PROMPT DETECTOR (กันย้ายเซิร์ฟเวอร์แจ้งหลุดปลอม + ยืนยัน 2.5 วิ)
------------------------------------------------------------------
local function parseErrorCodeFromText(msg)
	if type(msg) ~= "string" then return nil end
	return msg:match("Error Code:%s*(%d+)") or msg:match("Code:%s*(%d+)")
end

local function isTeleportInProgress()
	if Hub.Teleporting and (os.clock() - Hub.TeleportStartedAt) < 45 then
		return true
	end
	if os.clock() < Hub.TeleportGraceUntil then
		return true
	end
	return false
end

local function isTeleportOrTransientPrompt(title, msg, code)
	local hay = (tostring(title or "") .. " " .. tostring(msg or "")):lower()
	if hay:find("teleport", 1, true)
		or hay:find("joining", 1, true)
		or hay:find("connecting", 1, true)
		or hay:find("waiting for", 1, true)
		or hay:find("attempting to", 1, true)
		or hay:find("server is full", 1, true)
		or hay:find("game is full", 1, true)
		or hay:find("restricted", 1, true)
		or hay:find("retrying", 1, true) then
		return true
	end
	local cNum = tonumber(code)
	if cNum and cNum >= 769 and cNum <= 779 then
		return true
	end
	return false
end

local function isDisconnectRelevant(title, msg, code)
	local cNum = tonumber(code)
	if cNum and ((cNum >= 256 and cNum <= 299) or cNum == 524 or cNum == 529 or cNum == 610 or cNum == 103 or cNum == 260) then
		return true
	end
	local hay = (tostring(title or "") .. " " .. tostring(msg or "")):lower()
	return hay:find("disconnect", 1, true) ~= nil
		or hay:find("kicked", 1, true) ~= nil
		or hay:find("lost connection", 1, true) ~= nil
		or hay:find("same account", 1, true) ~= nil
		or hay:find("idle for", 1, true) ~= nil
		or hay:find("shut down", 1, true) ~= nil
		or hay:find("maintenance", 1, true) ~= nil
		or hay:find("unexpected client", 1, true) ~= nil
		or hay:find("internet connection", 1, true) ~= nil
		or hay:find("error code", 1, true) ~= nil
end

local function readActiveDisconnectPrompt()
	-- 1) ตรวจผ่าน GuiService.GetErrorMessage / GetErrorCode
	local okG, gMsg = pcall(function() return GuiService:GetErrorMessage() end)
	local okC, gCode = pcall(function() return GuiService:GetErrorCode() end)
	local codeNum = nil
	if okC and gCode and gCode ~= Enum.ConnectionError.OK then
		local cStr = tostring(gCode)
		codeNum = cStr:match("(%d+)")
		if not codeNum and type(gCode.Value) == "number" and gCode.Value > 0 then
			codeNum = tostring(gCode.Value)
		end
	end
	if okG and type(gMsg) == "string" and gMsg:match("%S") then
		local c = codeNum or parseErrorCodeFromText(gMsg)
		if not isTeleportOrTransientPrompt("Disconnected", gMsg, c) and isDisconnectRelevant("Disconnected", gMsg, c) then
			return "Disconnected", gMsg, c
		end
	end

	-- 2) ตรวจหน้าต่าง ErrorPrompt ที่ "กำลังแสดงจริง (Visible)" ใน CoreGui.RobloxPromptGui.promptOverlay
	if CoreGui then
		local rpg = CoreGui:FindFirstChild("RobloxPromptGui")
		if rpg and (not rpg:IsA("ScreenGui") or rpg.Enabled ~= false) then
			local overlay = rpg:FindFirstChild("promptOverlay")
			if overlay and isGuiVisible(overlay, rpg) then
				for _, child in ipairs(overlay:GetChildren()) do
					if (child.Name == "ErrorPrompt" or child:FindFirstChild("ErrorMessage", true)) and isGuiVisible(child, rpg) then
						local titleLbl = idx(child, "TitleFrame.ErrorTitle") or child:FindFirstChild("ErrorTitle", true)
						local msgLbl = idx(child, "MessageArea.ErrorFrame.ErrorMessage") or child:FindFirstChild("ErrorMessage", true)
						local tText = (titleLbl and titleLbl:IsA("TextLabel")) and titleLbl.Text or "Disconnected"
						local mText = (msgLbl and msgLbl:IsA("TextLabel")) and msgLbl.Text or ""
						if mText == "" then
							for _, d in ipairs(child:GetDescendants()) do
								if d:IsA("TextLabel") and isGuiVisible(d, rpg) and d.Text and #d.Text > #mText and d.Text ~= tText and d.Text ~= "Leave" and d.Text ~= "Reconnect" then
									mText = d.Text
								end
							end
						end
						if mText ~= "" then
							local c = parseErrorCodeFromText(mText) or codeNum
							if not isTeleportOrTransientPrompt(tText, mText, c) and isDisconnectRelevant(tText, mText, c) then
								return tText, mText, c
							end
						end
					end
				end
			end
		end
	end
	return nil, nil, nil
end

local function commitDisconnect(title, msg, code)
	if isTeleportInProgress() then return end
	local cleanMsg = tostring(msg or ""):gsub("^%s+", ""):gsub("%s+$", "")
	local cleanTitle = tostring(title or "Disconnected"):gsub("^%s+", ""):gsub("%s+$", "")
	if cleanTitle == "" then cleanTitle = "Disconnected" end
	local cleanCode = code and tostring(code):match("(%d+)") or parseErrorCodeFromText(cleanMsg)
	if cleanMsg == "" and not cleanCode then return end
	if isTeleportOrTransientPrompt(cleanTitle, cleanMsg, cleanCode) then return end
	if cleanMsg == "" then
		cleanMsg = "Disconnected (Error Code: " .. tostring(cleanCode) .. ")"
	end
	local key = cleanTitle .. "|" .. cleanMsg .. "|" .. tostring(cleanCode or "")
	if Hub.DisconnectSentKey == key then return end
	Hub.DisconnectSentKey = key
	Hub.Disconnected = true
	Hub.ClearPromptStreak = 0
	Hub.DisconnectInfo = {
		title = cleanTitle,
		message = cleanMsg,
		errorCode = cleanCode,
		at = os.time() * 1000,
	}
	Hub.SyncStatus = "หลุดจากเกม (" .. (cleanCode and ("Code " .. cleanCode) or "Disconnected") .. ")"
	pcall(Hub.Render)
	Hub.SyncToWeb(true, "disconnected")
end

local function scheduleDisconnect(title, msg, code)
	if isTeleportInProgress() then return end
	local cleanMsg = tostring(msg or ""):gsub("^%s+", ""):gsub("%s+$", "")
	local cleanTitle = tostring(title or "Disconnected"):gsub("^%s+", ""):gsub("%s+$", "")
	local cleanCode = code and tostring(code):match("(%d+)") or parseErrorCodeFromText(cleanMsg)
	if cleanMsg == "" and not cleanCode then return end
	if isTeleportOrTransientPrompt(cleanTitle, cleanMsg, cleanCode) then return end
	local key = cleanTitle .. "|" .. cleanMsg .. "|" .. tostring(cleanCode or "")
	if Hub.DisconnectSentKey == key or Hub.PendingDisconnectKey == key then return end

	Hub.PendingDisconnectKey = key
	Hub.PendingDisconnectToken = Hub.PendingDisconnectToken + 1
	local myToken = Hub.PendingDisconnectToken

	-- รอยืนยัน 2.5 วินาทีเพื่อให้แน่ใจว่าหลุดเกมจริง ไม่ใช่หน้าต่างชั่วคราวตอนกำลังย้ายเซิร์ฟเวอร์
	task.delay(2.5, function()
		if not Hub.Running or Hub.PendingDisconnectToken ~= myToken then return end
		Hub.PendingDisconnectKey = nil
		if isTeleportInProgress() then return end
		local activeT, activeM, activeC = readActiveDisconnectPrompt()
		if activeM then
			commitDisconnect(activeT or cleanTitle, activeM, activeC or cleanCode)
		end
	end)
end

local function checkDisconnectPrompt()
	if isTeleportInProgress() then
		Hub.PendingDisconnectKey = nil
		return false
	end
	local tText, mText, cNum = readActiveDisconnectPrompt()
	if mText then
		Hub.ClearPromptStreak = 0
		scheduleDisconnect(tText, mText, cNum)
		return true
	end
	-- ถ้าไม่พบหน้าต่างหลุดเกมแล้ว ยกเลิก pending และกู้คืนสถานะออนไลน์อัตโนมัติถ้าเคยติดค้าง
	Hub.PendingDisconnectKey = nil
	if Hub.Disconnected then
		Hub.ClearPromptStreak = Hub.ClearPromptStreak + 1
		if Hub.ClearPromptStreak >= 3 then
			Hub.Disconnected = false
			Hub.DisconnectInfo = nil
			Hub.DisconnectSentKey = nil
			Hub.ClearPromptStreak = 0
			Hub.SyncStatus = "กลับมาเชื่อมต่อปกติ • กำลังซิงค์..."
			pcall(Hub.Render)
			Hub.SyncToWeb(true, "recovered")
		end
	end
	return false
end

pcall(function()
	conn(GuiService.ErrorMessageChanged:Connect(function(msg)
		if isTeleportInProgress() then return end
		if type(msg) == "string" and msg:match("%S") then
			local c = parseErrorCodeFromText(msg)
			if not isTeleportOrTransientPrompt("Disconnected", msg, c) and isDisconnectRelevant("Disconnected", msg, c) then
				scheduleDisconnect("Disconnected", msg, c)
			end
		else
			pcall(checkDisconnectPrompt)
		end
	end))
end)

local function watchPromptOverlay(overlay)
	if not overlay then return end
	local function inspectPrompt(node)
		task.defer(function()
			pcall(checkDisconnectPrompt)
		end)
		pcall(function()
			local msgLbl = node:FindFirstChild("ErrorMessage", true)
			if msgLbl and msgLbl:IsA("TextLabel") then
				conn(msgLbl:GetPropertyChangedSignal("Text"):Connect(function()
					pcall(checkDisconnectPrompt)
				end))
			end
		end)
	end
	for _, ch in ipairs(overlay:GetChildren()) do inspectPrompt(ch) end
	conn(overlay.ChildAdded:Connect(inspectPrompt))
end

pcall(function()
	if CoreGui then
		local rpg = CoreGui:FindFirstChild("RobloxPromptGui")
		if rpg then
			local ov = rpg:FindFirstChild("promptOverlay")
			if ov then watchPromptOverlay(ov) end
			conn(rpg.ChildAdded:Connect(function(ch)
				if ch.Name == "promptOverlay" then watchPromptOverlay(ch) end
			end))
		else
			conn(CoreGui.ChildAdded:Connect(function(ch)
				if ch.Name == "RobloxPromptGui" then
					local ov = ch:FindFirstChild("promptOverlay") or ch:WaitForChild("promptOverlay", 5)
					if ov then watchPromptOverlay(ov) end
				end
			end))
		end
	end
end)

-- Hook 4 RemoteEvent จริงของเกม (รอ WaitForChild + ChildAdded กันพลาดตอน Auto-Execute เข้าเซิร์ฟใหม่เร็วกว่าโหลด endpoints)
local function attachRemoteEvent(ev, fn)
	if not ev or not ev:IsA("RemoteEvent") or Hub.HookedEvents[ev] then return end
	Hub.HookedEvents[ev] = true
	conn(ev.OnClientEvent:Connect(function(...)
		local args = table.pack(...)
		pcall(fn, args)
	end))
end

local EVENT_HANDLERS = {
	game_finished = function(args)
		local payload = nil
		local count = tonumber(args.n) or #args
		for i = 1, math.max(count, 2) do
			if type(args[i]) == "table" then
				payload = args[i]
				break
			end
		end
		if not payload then
			payload = {
				victory = (type(args[1]) == "boolean") and args[1] or nil,
				title = (type(args[1]) == "string") and args[1] or ((type(args[2]) == "string") and args[2] or nil),
			}
		end
		onGameFinished(payload)
	end,
	show_unit_and_item_rewards = function(args)
		onRealItemOrDropEvent("show_unit_and_item_rewards", args)
	end,
	show_drop_message = function(args)
		onRealItemOrDropEvent("show_drop_message", args)
	end,
	show_drop_message_custom = function(args)
		onRealItemOrDropEvent("show_drop_message_custom", args)
	end,
}

local function bindS2CFolder(s2c)
	if not s2c then return end
	for evName, handler in pairs(EVENT_HANDLERS) do
		local ev = s2c:FindFirstChild(evName)
		if ev then attachRemoteEvent(ev, handler) end
	end
	conn(s2c.ChildAdded:Connect(function(ch)
		local handler = EVENT_HANDLERS[ch.Name]
		if handler then attachRemoteEvent(ch, handler) end
	end))
end

do
	local epNow = RS:FindFirstChild("endpoints")
	local s2cNow = epNow and epNow:FindFirstChild("server_to_client")
	if s2cNow then
		bindS2CFolder(s2cNow)
	end
	task.spawn(function()
		local ep = RS:FindFirstChild("endpoints") or RS:WaitForChild("endpoints", 45)
		if not ep or not Hub.Running then return end
		local s2c = ep:FindFirstChild("server_to_client") or ep:WaitForChild("server_to_client", 45)
		if not s2c or not Hub.Running then return end
		bindS2CFolder(s2c)
		for evName, handler in pairs(EVENT_HANDLERS) do
			if not s2c:FindFirstChild(evName) then
				task.spawn(function()
					local ev = s2c:WaitForChild(evName, 45)
					if ev and Hub.Running then attachRemoteEvent(ev, handler) end
				end)
			end
		end
	end)
end

------------------------------------------------------------------
-- 5) TOAST NOTIFICATION (Top-Center Modern Frosted Cards)
------------------------------------------------------------------
local function shortNum(n)
	n = tonumber(n) or 0
	if n >= 1000000000 then return string.format("%.2fB", n / 1000000000) end
	if n >= 1000000 then return string.format("%.2fM", n / 1000000) end
	if n >= 10000 then return string.format("%.1fK", n / 1000) end
	return tostring(math.floor(n))
end
local function getTopOffsetY()
	local cam = workspace.CurrentCamera
	local vpX = cam and cam.ViewportSize.X or 1280
	return (vpX < 560) and 54 or 8
end
local function getMiniWidth()
	local cam = workspace.CurrentCamera
	local vpX = cam and cam.ViewportSize.X or 1280
	if vpX >= 620 then
		return math.max(308, math.min(358, math.floor(vpX - 270)))
	end
	return math.max(280, math.min(340, math.floor(vpX - 20)))
end
local function getHudWidth()
	if Hub.MiniOnly then return getMiniWidth() end
	local cam = workspace.CurrentCamera
	local vpX = cam and cam.ViewportSize.X or 1280
	if vpX >= 640 then
		return math.max(336, math.min(410, math.floor(vpX - 260)))
	end
	return math.max(310, math.min(370, math.floor(vpX - 20)))
end
local function getDrawerHeight()
	local cam = workspace.CurrentCamera
	local vpY = cam and cam.ViewportSize.Y or 720
	return math.max(220, math.min(410, math.floor(vpY - 88)))
end

local toastGui = Instance.new("ScreenGui")
toastGui.Name = "2K_RewardToasts"
toastGui.ResetOnSpawn = false
toastGui.DisplayOrder = 95
toastGui.IgnoreGuiInset = true
pcall(function() toastGui.Parent = (gethui and gethui()) or PG end)
if not toastGui.Parent then toastGui.Parent = PG end

local toastHolder = Instance.new("Frame")
toastHolder.AnchorPoint = Vector2.new(0.5, 0)
toastHolder.Size = UDim2.new(0, math.max(296, math.min(350, getMiniWidth())), 0, 220)
toastHolder.Position = UDim2.new(0.5, 0, 0, ${showInGameGui ? 'getTopOffsetY() + 60' : 'getTopOffsetY()'})
toastHolder.BackgroundTransparency = 1
toastHolder.Parent = toastGui
local tlist = Instance.new("UIListLayout", toastHolder)
tlist.Padding = UDim.new(0, 6)
tlist.SortOrder = Enum.SortOrder.LayoutOrder
tlist.VerticalAlignment = Enum.VerticalAlignment.Top
tlist.HorizontalAlignment = Enum.HorizontalAlignment.Center

local toastOrder = 0
function Hub.UpdateToastAnchor()
	if not toastHolder or not toastHolder.Parent then return end
	local w = math.max(296, math.min(352, getMiniWidth()))
	local topY = getTopOffsetY()
	if Hub.ShowGui and Hub.MainFrame and Hub.MainFrame.Parent and not Hub.HudDragged then
		local barH = Hub.MiniOnly and 44 or 52
		topY = Hub.MainFrame.Position.Y.Offset + barH + 8
	end
	toastHolder.Size = UDim2.new(0, w, 0, 220)
	pcall(function()
		TweenService:Create(toastHolder, TweenInfo.new(0.22, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
			Position = UDim2.new(0.5, 0, 0, topY),
		}):Play()
	end)
end

function Hub.Toast(_kind, title, sub, col, img)
	local accent = typeof(col) == "Color3" and col or rcol(col)
	local activeToasts = {}
	for _, ch in ipairs(toastHolder:GetChildren()) do
		if ch:IsA("Frame") then activeToasts[#activeToasts + 1] = ch end
	end
	if #activeToasts >= 3 then
		table.sort(activeToasts, function(a, b) return a.LayoutOrder < b.LayoutOrder end)
		pcall(function() activeToasts[1]:Destroy() end)
	end

	toastOrder = toastOrder + 1
	local f = Instance.new("Frame")
	f.LayoutOrder = toastOrder
	f.Size = UDim2.new(1, 0, 0, 50)
	f.BackgroundColor3 = Color3.fromRGB(11, 15, 22)
	f.BackgroundTransparency = 1
	f.BorderSizePixel = 0
	f.Parent = toastHolder
	Instance.new("UICorner", f).CornerRadius = UDim.new(0, 14)
	local fgrad = Instance.new("UIGradient", f)
	fgrad.Rotation = 135
	fgrad.Color = ColorSequence.new({
		ColorSequenceKeypoint.new(0, Color3.fromRGB(19, 25, 36)),
		ColorSequenceKeypoint.new(1, Color3.fromRGB(10, 14, 20)),
	})
	local st = Instance.new("UIStroke", f)
	st.Color = accent; st.Thickness = 1.1; st.Transparency = 1

	local bar = Instance.new("Frame")
	bar.Size = UDim2.fromOffset(3, 30)
	bar.Position = UDim2.fromOffset(7, 10)
	bar.BackgroundColor3 = accent
	bar.BackgroundTransparency = 1
	bar.BorderSizePixel = 0
	bar.Parent = f
	Instance.new("UICorner", bar).CornerRadius = UDim.new(1, 0)

	local tx = 52
	local icObj = nil
	if img and img ~= "" then
		tx = 58
		local ic = Instance.new("ImageLabel")
		ic.Size = UDim2.fromOffset(34, 34)
		ic.Position = UDim2.fromOffset(16, 8)
		ic.BackgroundColor3 = Color3.fromRGB(22, 28, 40)
		ic.Image = img
		ic.ImageTransparency = 1
		ic.ScaleType = Enum.ScaleType.Crop
		ic.BorderSizePixel = 0
		ic.Parent = f
		Instance.new("UICorner", ic).CornerRadius = UDim.new(0, 9)
		icObj = ic
	else
		local badge = Instance.new("Frame")
		badge.Size = UDim2.fromOffset(28, 28)
		badge.Position = UDim2.fromOffset(16, 11)
		badge.BackgroundColor3 = accent
		badge.BackgroundTransparency = 0.85
		badge.BorderSizePixel = 0
		badge.Parent = f
		Instance.new("UICorner", badge).CornerRadius = UDim.new(0, 9)
		local dot = Instance.new("Frame")
		dot.Size = UDim2.fromOffset(8, 8)
		dot.AnchorPoint = Vector2.new(0.5, 0.5)
		dot.Position = UDim2.fromScale(0.5, 0.5)
		dot.BackgroundColor3 = accent
		dot.BorderSizePixel = 0
		dot.Parent = badge
		Instance.new("UICorner", dot).CornerRadius = UDim.new(1, 0)
	end

	local t1 = Instance.new("TextLabel")
	t1.Size = UDim2.new(1, -tx - 60, 0, 18)
	t1.Position = UDim2.fromOffset(tx, 7)
	t1.BackgroundTransparency = 1
	t1.Font = Enum.Font.GothamBold
	t1.TextSize = 12
	t1.TextXAlignment = Enum.TextXAlignment.Left
	t1.TextColor3 = Color3.fromRGB(244, 248, 252)
	t1.TextTransparency = 1
	t1.TextTruncate = Enum.TextTruncate.AtEnd
	t1.Text = tostring(title)
	t1.Parent = f

	local tTime = Instance.new("TextLabel")
	tTime.AnchorPoint = Vector2.new(1, 0)
	tTime.Position = UDim2.new(1, -10, 0, 8)
	tTime.Size = UDim2.fromOffset(50, 16)
	tTime.BackgroundTransparency = 1
	tTime.Font = Enum.Font.GothamMedium
	tTime.TextSize = 9
	tTime.TextXAlignment = Enum.TextXAlignment.Right
	tTime.TextColor3 = accent
	tTime.TextTransparency = 1
	tTime.Text = clock()
	tTime.Parent = f

	local t2 = Instance.new("TextLabel")
	t2.Size = UDim2.new(1, -tx - 10, 0, 16)
	t2.Position = UDim2.fromOffset(tx, 26)
	t2.BackgroundTransparency = 1
	t2.Font = Enum.Font.Gotham
	t2.TextSize = 10
	t2.TextXAlignment = Enum.TextXAlignment.Left
	t2.TextColor3 = Color3.fromRGB(172, 186, 206)
	t2.TextTransparency = 1
	t2.TextTruncate = Enum.TextTruncate.AtEnd
	t2.Text = tostring(sub or "")
	t2.Parent = f

	pcall(function()
		local ti = TweenInfo.new(0.22, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
		TweenService:Create(f, ti, { BackgroundTransparency = 0.06 }):Play()
		TweenService:Create(st, ti, { Transparency = 0.4 }):Play()
		TweenService:Create(bar, ti, { BackgroundTransparency = 0 }):Play()
		TweenService:Create(t1, ti, { TextTransparency = 0 }):Play()
		TweenService:Create(tTime, ti, { TextTransparency = 0 }):Play()
		TweenService:Create(t2, ti, { TextTransparency = 0 }):Play()
		if icObj then TweenService:Create(icObj, ti, { ImageTransparency = 0 }):Play() end
	end)

	task.spawn(function()
		task.wait(3.8)
		pcall(function()
			local to = TweenInfo.new(0.32, Enum.EasingStyle.Quad, Enum.EasingDirection.In)
			TweenService:Create(f, to, { BackgroundTransparency = 1 }):Play()
			TweenService:Create(st, to, { Transparency = 1 }):Play()
			TweenService:Create(bar, to, { BackgroundTransparency = 1 }):Play()
			TweenService:Create(t1, to, { TextTransparency = 1 }):Play()
			TweenService:Create(tTime, to, { TextTransparency = 1 }):Play()
			TweenService:Create(t2, to, { TextTransparency = 1 }):Play()
			if icObj then TweenService:Create(icObj, to, { ImageTransparency = 1 }):Play() end
		end)
		task.wait(0.36)
		pcall(function() f:Destroy() end)
	end)
end
${combinedGuiSection}
function Hub.Stop()
	Hub.Running = false
	for _, c in ipairs(Hub.Conns) do pcall(function() c:Disconnect() end) end
	pcall(function() Hub.InvalidatePics() end)
	pcall(function() if gui then gui:Destroy() end end)
	pcall(function() toastGui:Destroy() end)
end

------------------------------------------------------------------
-- 7) LOOP (ตรวจด่าน + Real-Time HUD 1s + Heartbeat ตามรอบ AUTO_SYNC_SEC)
------------------------------------------------------------------
pcall(Hub.SnapStats)
pcall(Hub.ReadTeam)
pcall(Hub.ReadBag)
pcall(Hub.UpdateLocation)
Hub.PicMode = Hub.Flags.Pic
pcall(Hub.UpdateHud)
pcall(Hub.Render)

-- ดักสัญญาณ Wave / LastWave เปลี่ยนแบบทันที (0 ดีเลย์)
local function hookWaveSignal(obj)
	if not obj or not Hub.Running then return end
	if (obj.Name == "_wave_num" or obj.Name == "_is_last_wave") and obj:IsA("ValueBase") then
		conn(obj.Changed:Connect(function()
			if not Hub.Running then return end
			if not Hub.Stage then Hub.Stage = { inLobby = false, name = "กำลังเล่นในด่าน" } end
			if obj.Name == "_wave_num" then
				Hub.Stage.wave = tonumber(obj.Value) or Hub.Stage.wave or 0
				Hub.Stage.inLobby = false
			elseif obj.Name == "_is_last_wave" then
				Hub.Stage.isLastWave = obj.Value == true
			end
			if Hub.UpdateHud then pcall(Hub.UpdateHud) end
			if Hub.HudExpanded and Hub.Tab == "level" then pcall(Hub.Render) end
		end))
	end
end
hookWaveSignal(workspace:FindFirstChild("_wave_num"))
hookWaveSignal(workspace:FindFirstChild("_is_last_wave"))
conn(workspace.ChildAdded:Connect(hookWaveSignal))

-- ลูป 1: อัปเดต HUD เรียลไทม์ทุก 1 วิ + ตรวจด่านทุก 2 วิ + ค่าเงิน/ทีมทุก 3 วิ
task.spawn(function()
	local tickCount = 0
	while Hub.Running do
		pcall(checkDisconnectPrompt)
		if not Hub.Disconnected then
			local wvNow = workspace:FindFirstChild("_wave_num")
			if wvNow and wvNow:IsA("ValueBase") and Hub.Stage and not Hub.Stage.inLobby then
				Hub.Stage.wave = tonumber(wvNow.Value) or Hub.Stage.wave or 0
			end
			if tickCount % 2 == 0 then
				pcall(Hub.UpdateLocation)
			end
			if tickCount % 3 == 0 then
				pcall(Hub.SnapStats)
				pcall(Hub.ReadTeam)
				if Hub.HudExpanded and Hub.Tab == "level" then pcall(Hub.Render) end
			end
		end
		if Hub.UpdateHud then pcall(Hub.UpdateHud) end
		tickCount = tickCount + 1
		task.wait(1)
	end
end)

-- ลูป 2: กู้คิวรางวัลจบด่านที่ค้างจากเซิร์ฟก่อนหน้า + รอโหลดข้อมูลเสร็จก่อนส่งครั้งแรก + Heartbeat & Retry คิวค้าง
task.spawn(function()
	local restoredCount = restorePendingRunsQueue()
	if restoredCount > 0 then
		recomputeHubTotals()
	end
	local waitedLoad = 0
	while Hub.Running and not Hub.Disconnected and waitedLoad < 12 do
		pcall(Hub.SnapStats)
		pcall(Hub.ReadTeam)
		local bList = {}
		pcall(function() bList = Hub.ReadBag() end)
		local stCur = Hub.CurrentStats or {}
		local ready = (#Hub.TeamList > 0) or (#bList > 0) or (safeNum(stCur.gold_amount) > 0) or (safeNum(stCur.gem_amount) > 0)
		if ready then break end
		task.wait(0.5)
		waitedLoad = waitedLoad + 0.5
	end
	if Hub.Running and not Hub.Disconnected then
		pcall(Hub.UpdateLocation)
		if not Hub.Stage or Hub.Stage.inLobby then
			local stageWait = 0
			while Hub.Running and not Hub.Disconnected and stageWait < 3.5 do
				local mcWait = workspace:FindFirstChild("_MAP_CONFIG")
				local isLWait = mcWait and mcWait:FindFirstChild("IsLobby")
				local inStageHint = (isLWait and isLWait:IsA("BoolValue") and isLWait.Value == false)
					or (workspace:FindFirstChild("_wave_num") ~= nil)
					or (workspace:FindFirstChild("_is_last_wave") ~= nil)
				if not inStageHint and not mcWait then break end
				task.wait(0.5)
				stageWait = stageWait + 0.5
				pcall(Hub.UpdateLocation)
				if Hub.Stage and not Hub.Stage.inLobby then break end
			end
		end
		pcall(Hub.Render)
		Hub.SyncToWeb(true, restoredCount > 0 and "pending_flush" or "startup")
	end
	task.delay(4, function()
		if Hub.Running and not Hub.Disconnected then pcall(Hub.ScanAndUploadGameAssets, false) end
	end)
	while Hub.Running do
		task.wait(5)
		if not Hub.Running then break end
		if not Hub.Disconnected and not Hub.HttpBlocked then
			if Hub.UnsentRewards then
				pcall(Hub.SyncToWeb, true, "pending_flush")
			elseif Hub.Stage and not Hub.Stage.inLobby and Hub.LastSyncedStageSig ~= stageSig(Hub.Stage) and (os.clock() - (Hub.LastStageSyncTry or 0)) >= 8 then
				Hub.LastStageSyncTry = os.clock()
				pcall(Hub.SyncToWeb, true, "stage_update")
			elseif (os.clock() - Hub.LastSync) >= AUTO_SYNC_SEC then
				pcall(Hub.SyncToWeb, true, "heartbeat")
			end
		end
	end
end)

Hub.Toast("info", "2K AA Vault v" .. SCRIPT_VERSION .. " พร้อมทำงาน", tostring(Hub.Stage.name) .. " • ทีม " .. tostring(#Hub.TeamList) .. "/6 • เช็คทุก " .. AUTO_SYNC_SEC .. " วิ (จบด่านส่งทันที)", Color3.fromRGB(16, 245, 160), Hub.Stage.mapImg)
`;
}
