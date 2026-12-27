--- @class Previews
--- Draws the previews of the Studio Elements pages, dark and light side by side, in pages to
--- capture. It runs in Studio, from a clone of the kit that it patches, see `crop.mjs`.

local CoreGui = game:GetService("CoreGui")
local StarterGui = game:GetService("StarterGui")

local kit = script.Parent
local PAGE = Vector2.new(1900, 1010)
local FORCED = "PreviewOpen"

--- Popups open on a click or a hover. In the clone, they start open for the scenes that ask for it.
local function patch(folder: string, name: string, from: string, to: string)
	local module = kit[folder][name]
	local first, last = string.find(module.Source, from, 1, true)
	assert(first, `{name} changed: {from}`)
	module.Source = string.sub(module.Source, 1, first - 1) .. to .. string.sub(module.Source, last + 1)
end

local forced = `(game:GetService("CoreGui"):GetAttribute("{FORCED}") == true)`
for _, name in { "Dropdown", "Combobox", "ColorPicker", "DatePicker", "IconPicker", "SequenceField" } do
	patch("Components", name, "local open = fluid.source(false)", `local open = fluid.source({forced})`)
end
patch(
	"Hooks",
	"useHoverIntent",
	"local hovering = fluid.source(false)",
	`local hovering = fluid.source(false)\n\tlocal forced = {forced}`
)
patch("Hooks", "useHoverIntent", "local wanted = hovering()", "local wanted = forced or hovering()")

local E = require(kit)
local fluid = require(kit.RobloxPackages.fluid)
local previewStory = require(kit.Utils.previewStory)
local create = fluid.create
local ACCENT = Color3.fromRGB(71, 129, 255)
local GRADIENT = ColorSequence.new(ACCENT, Color3.fromRGB(235, 85, 85))

local function yes()
	return true
end

local function nothing() end

local function frame(width: number, height: number, ...: any)
	return create("Frame")({ Size = UDim2.fromOffset(width, height), BackgroundTransparency = 1, ... })
end

local function stack(width: number, ...: any)
	local children = { ... }
	for index, child in children do
		child.LayoutOrder = index
	end
	return create("Frame")({
		Size = UDim2.fromOffset(width, 0),
		AutomaticSize = Enum.AutomaticSize.Y,
		BackgroundTransparency = 1,
		create("UIListLayout")({ Padding = UDim.new(0, 8), SortOrder = Enum.SortOrder.LayoutOrder }),
		children,
	})
end

local function row(...: any)
	local children = { ... }
	for index, child in children do
		child.LayoutOrder = index
	end
	return create("Frame")({
		AutomaticSize = Enum.AutomaticSize.XY,
		BackgroundTransparency = 1,
		create("UIListLayout")({
			FillDirection = Enum.FillDirection.Horizontal,
			VerticalAlignment = Enum.VerticalAlignment.Center,
			Padding = UDim.new(0, 8),
			SortOrder = Enum.SortOrder.LayoutOrder,
		}),
		children,
	})
end

local function muted(text: string)
	return E.Label({ Text = text, TextColor = "Muted" })
end

local function panel(text: string)
	return function()
		return E.Label({
			Size = UDim2.fromScale(1, 1),
			AutomaticSize = Enum.AutomaticSize.None,
			Text = text,
			TextColor = "Muted",
		})
	end
end

local function card()
	return E.Card({
		Size = UDim2.fromOffset(260, 0),
		E.CardHeader({
			LayoutOrder = 1,
			E.CardTitle({ LayoutOrder = 1, Text = "Create project" }),
			E.CardDescription({ LayoutOrder = 2, Text = "Deploy it in one click." }),
		}),
		E.CardContent({
			LayoutOrder = 2,
			E.Input({ Size = UDim2.new(1, 0, 0, 24), Value = "Baseplate" }),
		}),
		E.CardFooter({
			LayoutOrder = 3,
			E.Button({ LayoutOrder = 1, Text = "Cancel" }),
			E.Button({ LayoutOrder = 2, Text = "Create", Variant = "Primary" }),
		}),
	})
end

type Scene = { Size: { number }, Open: boolean?, Story: string?, Build: (() -> any)? }

--- `Size` is the size of one theme. `Story` shows a story of the kit as it is.
local scenes: { [string]: Scene } = {
	Background = {
		Size = { 300, 120 },
		Build = function()
			return muted("Everything goes in here")
		end,
	},
	Label = {
		Size = { 300, 120 },
		Build = function()
			return stack(
				140,
				E.Label({ Text = "Default" }),
				muted("Muted"),
				E.Label({ Text = "Bold", FontWeight = Enum.FontWeight.Bold })
			)
		end,
	},
	Text = {
		Size = { 340, 200 },
		Build = function()
			local children = {}
			for _, variant in { "Lead", "Body", "Strong", "Muted", "Caption", "Code", "Quote" } do
				table.insert(
					children,
					E.Text({ Text = `{variant}: moves the selection to the ground.`, Variant = variant })
				)
			end
			return stack(290, table.unpack(children))
		end,
	},
	Header = {
		Size = { 340, 190 },
		Build = function()
			return stack(
				290,
				E.Header({
					Text = "Export",
					Description = "Choose what goes in the file.",
					Icon = "gear",
					Trailing = E.IconButton({ Icon = "x" }),
				}),
				E.Header({ Level = 2, Text = "Format" }),
				E.Header({ Level = 3, Text = "Compression" })
			)
		end,
	},
	Separator = { Size = { 300, 140 }, Story = "Separator" },
	Icon = {
		Size = { 300, 90 },
		Build = function()
			return row(
				E.Icon({ Icon = "gear" }),
				E.Icon({ Icon = "trash-can" }),
				E.Icon({ Icon = "magnifying-glass" }),
				E.Icon({ Icon = "star-filled", Color = "Accent", IconSize = 24 }),
				E.Icon({ Icon = "cube", IconSize = 32 })
			)
		end,
	},
	Button = {
		Size = { 340, 190 },
		Build = function()
			return stack(
				260,
				row(
					E.Button({ Text = "Cancel" }),
					E.Button({ Text = "Save", Variant = "Primary" }),
					E.Button({ Text = "Delete", Variant = "Danger" })
				),
				row(
					E.Button({ Text = "Favorite", Icon = "star-filled" }),
					E.Button({ Text = "Disabled", Disabled = true })
				),
				E.Button({
					Text = "Auto-complete",
					Description = "With a description below",
					Icon = "gear",
					Arrow = true,
				})
			)
		end,
	},
	IconButton = {
		Size = { 300, 90 },
		Build = function()
			return row(
				E.IconButton({ Icon = "plus-large" }),
				E.IconButton({ Icon = "pencil", Selected = true }),
				E.IconButton({ Icon = "trash-can" }),
				E.IconButton({ Icon = "gear", Disabled = true })
			)
		end,
	},
	CopyButton = {
		Size = { 300, 90 },
		Build = function()
			return row(
				E.Text({ Text = "#4781FF", Variant = "Body", Size = UDim2.fromOffset(60, 18) }),
				E.CopyButton({ Value = "#4781FF" })
			)
		end,
	},
	PasteButton = {
		Size = { 300, 90 },
		Build = function()
			return row(
				E.Input({ Size = UDim2.fromOffset(180, 24), Placeholder = "Paste a color" }),
				E.PasteButton({ Pasted = nothing })
			)
		end,
	},
	MenuButton = {
		Size = { 380, 170 },
		Build = function()
			return stack(
				330,
				E.MenuButton({
					Icon = "gear",
					Text = "Auto-complete",
					Description = "Customize basic settings",
					Count = "9 settings",
				}),
				E.MenuButton({
					Icon = "square-code",
					Text = "Snippets",
					Description = "Your own pieces of code",
					Count = "12",
				})
			)
		end,
	},
	Alert = {
		Size = { 380, 220 },
		Build = function()
			return stack(
				330,
				E.Alert({ Variant = "Info", Text = "Hold Shift to go faster" }),
				E.Alert({ Variant = "Success", Text = "12 modules exported" }),
				E.Alert({
					Variant = "Warning",
					Text = "Nothing is selected",
					Description = "Select a model in the Explorer first.",
				}),
				E.Alert({ Variant = "Error", Text = "The file could not be read", Dismissed = nothing })
			)
		end,
	},
	Badge = { Size = { 320, 170 }, Story = "Badge" },

	Card = { Size = { 310, 240 }, Build = card },
	CardHeader = {
		Size = { 310, 110 },
		Build = function()
			return E.Card({
				Size = UDim2.fromOffset(260, 0),
				E.CardHeader({
					E.CardTitle({ LayoutOrder = 1, Text = "Create project" }),
					E.CardDescription({ LayoutOrder = 2, Text = "Deploy it in one click." }),
				}),
			})
		end,
	},
	CardTitle = {
		Size = { 310, 80 },
		Build = function()
			return E.CardTitle({ Text = "Create project" })
		end,
	},
	CardDescription = {
		Size = { 310, 80 },
		Build = function()
			return E.CardDescription({ Text = "Deploy it in one click." })
		end,
	},
	CardContent = {
		Size = { 310, 110 },
		Build = function()
			return E.Card({
				Size = UDim2.fromOffset(260, 0),
				E.CardContent({ E.Input({ Size = UDim2.new(1, 0, 0, 24), Value = "Baseplate" }) }),
			})
		end,
	},
	CardFooter = {
		Size = { 310, 110 },
		Build = function()
			return E.Card({
				Size = UDim2.fromOffset(260, 0),
				E.CardFooter({
					E.Button({ LayoutOrder = 1, Text = "Cancel" }),
					E.Button({ LayoutOrder = 2, Text = "Create", Variant = "Primary" }),
				}),
			})
		end,
	},
	ScrollFrame = {
		Size = { 300, 200 },
		Build = function()
			local children = {}
			for index = 1, 20 do
				table.insert(children, E.Label({ LayoutOrder = index, Text = `Row {index}` }))
			end
			return E.Card({
				Size = UDim2.fromOffset(240, 150),
				AutomaticSize = Enum.AutomaticSize.None,
				E.ScrollFrame({ Size = UDim2.fromScale(1, 1), children }),
			})
		end,
	},
	Section = { Size = { 350, 220 }, Story = "Section" },
	Property = { Size = { 350, 340 }, Story = "Property" },
	Resizable = {
		Size = { 380, 200 },
		Build = function()
			return frame(
				330,
				150,
				E.Card({
					Size = UDim2.fromScale(1, 1),
					AutomaticSize = Enum.AutomaticSize.None,
					E.Resizable({
						Size = UDim2.fromScale(1, 1),
						Panels = {
							{ Size = 0.35, MinSize = 60, Render = panel("Sidebar") },
							{
								Render = function()
									return E.Resizable({
										Size = UDim2.fromScale(1, 1),
										Orientation = "Vertical",
										Panels = {
											{ Render = panel("Preview") },
											{ Size = 0.4, Render = panel("Output") },
										},
									})
								end,
							},
						},
					}),
				})
			)
		end,
	},
	NavBar = {
		Size = { 380, 180 },
		Build = function()
			return frame(
				330,
				130,
				E.NavBar({
					Size = UDim2.fromScale(1, 1),
					Value = "Settings",
					Tabs = {
						{ Value = "Home", Icon = "house", Render = panel("Home page") },
						{ Value = "Settings", Icon = "gear", Render = panel("Settings page") },
						{ Value = "About", Render = panel("About page") },
					},
				})
			)
		end,
	},
	Toolbar = { Size = { 370, 90 }, Story = "Toolbar" },
	Carousel = { Size = { 310, 200 }, Story = "Carousel" },

	Checkbox = { Size = { 300, 130 }, Story = "Checkbox" },
	Switch = { Size = { 300, 100 }, Story = "Switch" },
	ToggleButton = { Size = { 300, 150 }, Story = "ToggleButton" },
	RadioButton = {
		Size = { 300, 130 },
		Build = function()
			return stack(
				240,
				E.RadioButton({ Text = "Relative paths", Description = "script.Parent.Module", Value = true }),
				E.RadioButton({ Text = "Absolute paths", Description = "game.ReplicatedStorage.Module", Value = false })
			)
		end,
	},
	RadioGroup = {
		Size = { 300, 130 },
		Build = function()
			return frame(
				200,
				76,
				E.RadioGroup({
					Value = "Double",
					Options = {
						{ Value = "Double", Text = "Double quotes" },
						{ Value = "Single", Text = "Single quotes" },
						{ Value = "Backtick", Text = "Backticks" },
					},
				})
			)
		end,
	},
	Input = { Size = { 300, 180 }, Story = "Input" },
	TextArea = { Size = { 330, 175 }, Story = "TextArea" },
	NumericInput = { Size = { 330, 215 }, Story = "NumericInput" },
	VectorInput = {
		Size = { 300, 150 },
		Build = function()
			return stack(
				220,
				E.VectorInput({ Size = UDim2.new(1, 0, 0, 24), Value = Vector3.new(0, 4, 0) }),
				E.VectorInput({ Size = UDim2.new(1, 0, 0, 24), Value = UDim2.new(1, -16, 0, 24) }),
				E.VectorInput({ Size = UDim2.new(1, 0, 0, 24), Value = Vector2.new(0.5, 1), Disabled = true })
			)
		end,
	},
	Slider = { Size = { 300, 100 }, Story = "Slider" },
	Dropdown = {
		Size = { 300, 190 },
		Open = true,
		Build = function()
			return frame(
				220,
				150,
				E.Dropdown({
					Size = UDim2.new(1, 0, 0, 24),
					Value = "New",
					Options = {
						{ Value = "New", Text = "New", Icon = "plus-large", Group = "Edit" },
						{ Value = "Delete", Text = "Delete", Icon = "trash-can", Group = "Edit" },
						{ Value = "Settings", Text = "Settings", Icon = "gear", Group = "Window" },
					},
				})
			)
		end,
	},
	Combobox = {
		Size = { 300, 230 },
		Open = true,
		Build = function()
			return frame(
				220,
				190,
				E.Combobox({
					Size = UDim2.new(1, 0, 0, 24),
					Value = "Workspace",
					MaxHeight = 110,
					Options = {
						"Workspace",
						"Players",
						"Lighting",
						"ReplicatedFirst",
						"ReplicatedStorage",
						"ServerStorage",
					},
				})
			)
		end,
	},
	CodeEditor = {
		Size = { 420, 210 },
		Build = function()
			return E.CodeEditor({
				Size = UDim2.fromOffset(370, 160),
				Value = 'local Players = game:GetService("Players")\n\n-- says hello to everyone\nPlayers.PlayerAdded:Connect(function(player)\n\tprint("Hello", player.Name)\nend)',
			})
		end,
	},

	ColorPicker = {
		Size = { 300, 310 },
		Open = true,
		Build = function()
			return frame(236, 270, E.ColorPicker({ Size = UDim2.new(1, 0, 0, 24), Value = ACCENT }))
		end,
	},
	ColorPanel = { Size = { 300, 260 }, Story = "ColorPanel" },
	ColorSequencePicker = { Size = { 330, 130 }, Story = "ColorSequencePicker" },
	NumberSequencePicker = { Size = { 330, 240 }, Story = "NumberSequencePicker" },
	SequenceField = {
		Size = { 360, 190 },
		Open = true,
		Build = function()
			return frame(300, 150, E.SequenceField({ Size = UDim2.new(1, 0, 0, 24), Value = GRADIENT }))
		end,
	},
	DatePicker = {
		Size = { 300, 290 },
		Open = true,
		Build = function()
			return frame(
				220,
				250,
				E.DatePicker({ Size = UDim2.new(1, 0, 0, 24), Value = { Year = 2026, Month = 12, Day = 24 } })
			)
		end,
	},
	Calendar = { Size = { 300, 250 }, Story = "Calendar" },
	IconPicker = {
		Size = { 340, 330 },
		Open = true,
		Build = function()
			return frame(260, 290, E.IconPicker({ Size = UDim2.new(1, 0, 0, 24), Value = "gear-filled" }))
		end,
	},
	IconGrid = {
		Size = { 340, 230 },
		Build = function()
			return frame(290, 180, E.IconGrid({ Size = UDim2.fromScale(1, 1), Value = "gear" }))
		end,
	},
	InstancePicker = { Size = { 300, 110 }, Story = "InstancePicker" },
	AnchorPointField = {
		Size = { 300, 90 },
		Build = function()
			return frame(200, 24, E.AnchorPointField({ Size = UDim2.new(1, 0, 0, 24), Value = Vector2.new(0.5, 0.5) }))
		end,
	},
	AnchorPointPicker = { Size = { 300, 200 }, Story = "AnchorPointPicker" },

	Popover = {
		Size = { 300, 170 },
		Build = function()
			return frame(
				200,
				130,
				E.Button({
					Text = "Options",
					E.Popover({
						Open = yes,
						Align = "Start",
						Padding = 10,
						Render = function()
							return stack(
								140,
								E.Checkbox({ Text = "Show icons", Value = true }),
								E.Checkbox({ Text = "Show times", Value = false })
							)
						end,
					}),
				})
			)
		end,
	},
	Tooltip = {
		Size = { 300, 130 },
		Open = true,
		Build = function()
			return E.Button({ Text = "Save", E.Tooltip({ Text = "Save the place", Shortcut = "Ctrl+S" }) })
		end,
	},
	HoverCard = {
		Size = { 320, 190 },
		Open = true,
		Build = function()
			return frame(
				120,
				150,
				E.Button({
					Text = "ReplicatedStorage",
					E.HoverCard({
						Title = "ReplicatedStorage",
						Description = "Replicated to every client.",
						Render = function()
							return E.Badge({ Text = "Service", Variant = "Accent" })
						end,
					}),
				})
			)
		end,
	},
	Dialog = {
		Size = { 380, 220 },
		Build = function()
			return frame(
				1,
				1,
				E.Dialog({
					Open = yes,
					Width = 300,
					Title = "Delete the snippet?",
					Description = "This cannot be undone.",
					Dismissed = nothing,
					Actions = { { Text = "Cancel" }, { Text = "Delete", Variant = "Danger" } },
				})
			)
		end,
	},
	Sheet = {
		Size = { 380, 220 },
		Build = function()
			return frame(
				330,
				180,
				muted("The page under it"),
				E.Sheet({
					Open = yes,
					Title = "Outline",
					Side = "Right",
					Width = 220,
					Dismissed = nothing,
					Render = panel("Click the top bar to go back"),
				})
			)
		end,
	},
	Drawer = {
		Size = { 380, 220 },
		Build = function()
			return frame(
				330,
				180,
				E.Drawer({
					Open = yes,
					Title = "Modules autocomplete",
					Icon = "circle-i",
					Dismissed = nothing,
					Render = function()
						return E.Label({
							Size = UDim2.fromScale(1, 0),
							AutomaticSize = Enum.AutomaticSize.Y,
							Text = "Suggests every module of the game while you type.",
							TextColor = "Muted",
							TextWrapped = true,
							TextXAlignment = Enum.TextXAlignment.Left,
						})
					end,
				})
			)
		end,
	},
	ContextMenu = {
		Size = { 300, 190 },
		Build = function()
			local point = fluid.source(Vector2.zero)
			return create("Frame")({
				Size = UDim2.fromOffset(200, 150),
				BackgroundTransparency = 1,
				fluid.changed("AbsolutePosition", function(position: Vector2)
					point(position + Vector2.new(10, 10))
				end),
				E.ContextMenu({
					Open = yes,
					Point = point,
					Activated = nothing,
					Dismissed = nothing,
					Options = {
						{ Value = "Copy", Text = "Copy", Icon = "two-stacked-squares", Shortcut = "Ctrl+C" },
						{ Value = "Rename", Text = "Rename", Icon = "pencil", Shortcut = "F2" },
						{ Value = "Delete", Text = "Delete", Icon = "trash-can", Shortcut = "Del" },
					},
				}),
			})
		end,
	},
	Command = {
		Size = { 420, 300 },
		Build = function()
			return frame(
				1,
				1,
				E.Command({
					Open = yes,
					Width = 340,
					Activated = nothing,
					Dismissed = nothing,
					Options = {
						{
							Value = "NewScript",
							Text = "New script",
							Icon = "square-code",
							Group = "Create",
							Shortcut = "Ctrl+N",
						},
						{ Value = "NewModule", Text = "New module", Icon = "cube", Group = "Create" },
						{
							Value = "Find",
							Text = "Find in files",
							Icon = "magnifying-glass",
							Group = "Edit",
							Shortcut = "Ctrl+Shift+F",
						},
						{ Value = "Settings", Text = "Open settings", Icon = "gear", Group = "Window" },
					},
				})
			)
		end,
	},
	Toaster = {
		Size = { 290, 210 },
		Build = function()
			local toasts = E.useToasts()
			toasts.Show({ Title = "Exported", Text = "12 modules", Kind = "Success", Duration = 0 })
			toasts.Show({ Text = "Nothing is selected", Kind = "Warning", Duration = 0 })
			toasts.Show({ Text = "Snippet deleted", Duration = 0, Action = { Text = "Undo", Activated = nothing } })
			return frame(1, 1, E.Toaster({ Toasts = toasts }))
		end,
	},

	ProgressBar = { Size = { 300, 130 }, Story = "ProgressBar" },
	LoadingDots = { Size = { 300, 90 }, Story = "LoadingDots" },

	TreeView = {
		Size = { 330, 220 },
		Build = function()
			local house = Instance.new("Model")
			house.Name = "House"
			local walls = Instance.new("Folder")
			walls.Name = "Walls"
			walls.Parent = house
			for _, name in { "Front", "Back" } do
				local part = Instance.new("Part")
				part.Name = name
				part.Parent = walls
			end
			local door = Instance.new("Part")
			door.Name = "Door"
			door.Parent = house
			Instance.new("Script").Parent = door
			Instance.new("PointLight").Parent = door
			fluid.cleanup(house)

			local tree = E.useInstanceTree()
			return E.Card({
				Size = UDim2.fromOffset(280, 170),
				AutomaticSize = Enum.AutomaticSize.None,
				E.TreeView({
					Size = UDim2.fromScale(1, 1),
					Roots = { house },
					Expanded = { house, walls, door },
					GetChildren = tree.GetChildren,
					GetText = tree.GetText,
					GetIcon = tree.GetIcon,
					Selected = { door },
				}),
			})
		end,
	},
	VirtualList = {
		Size = { 330, 220 },
		Build = function()
			local items = {}
			for index = 1, 10000 do
				items[index] = `Item {index}`
			end
			return E.Card({
				Size = UDim2.fromOffset(280, 170),
				AutomaticSize = Enum.AutomaticSize.None,
				E.VirtualList({
					Size = UDim2.fromScale(1, 1),
					Items = items,
					RowHeight = 22,
					Render = function(item)
						return E.Label({ Text = item, Position = UDim2.fromOffset(8, 2) })
					end,
				}),
			})
		end,
	},
	PropertyGrid = { Size = { 370, 550 }, Story = "PropertyGrid" },
	PropertyRow = {
		Size = { 370, 90 },
		Build = function()
			return frame(
				320,
				26,
				E.PropertyRow({
					Size = UDim2.new(1, 0, 0, 26),
					Info = {
						Name = "Offset",
						Get = function()
							return Vector3.new(0, 4, 0)
						end,
						Set = nothing,
					},
					SelectedPart = function()
						return nil
					end,
					Activated = nothing,
				})
			)
		end,
	},
	TagEditor = {
		Size = { 350, 120 },
		Build = function()
			return frame(
				300,
				70,
				E.TagEditor({
					Tags = { "Door", "Enemy", { Name = "Light", IsMixed = true } },
					Added = nothing,
					Removed = nothing,
				})
			)
		end,
	},
	AttributeEditor = {
		Size = { 350, 190 },
		Build = function()
			local sword = Instance.new("Folder")
			sword:SetAttribute("Rarity", "Epic")
			sword:SetAttribute("Damage", 25)
			sword:SetAttribute("Glow", Color3.fromRGB(80, 170, 255))
			sword:SetAttribute("Finish", Enum.Material.Neon)
			local attributes = E.useInstanceAttributes(function()
				return { sword }
			end, { Enums = { Rarity = { "Common", "Rare", "Epic", "Legendary" } } })
			return frame(
				300,
				140,
				E.AttributeEditor({
					Attributes = attributes.Items,
					Saved = attributes.Save,
					Removed = attributes.Remove,
				})
			)
		end,
	},
	LogView = {
		Size = { 510, 170 },
		Build = function()
			local now = 1798135200
			return E.LogView({
				Size = UDim2.fromOffset(460, 120),
				Messages = {
					{ Kind = "Output", Text = "Server started", Time = now },
					{ Kind = "Info", Text = "Loaded 12 modules in 34 ms", Time = now + 0.12 },
					{ Kind = "Output", Text = "Waiting for players", Time = now + 0.5, Count = 6 },
					{
						Kind = "Warning",
						Text = "Infinite yield possible on 'Workspace:WaitForChild(\"Map\")'",
						Time = now + 5.2,
					},
					{
						Kind = "Error",
						Text = "ServerScriptService.Round:42: attempt to index nil with 'Position'",
						Time = now + 6.7,
					},
				},
			})
		end,
	},
}

type Cell = { Name: string, X: number, Y: number, Width: number, Height: number }

--- Rows of cells, the tallest first, until the page is full.
local function layout(): { { Cell } }
	local names = {}
	for name in scenes do
		table.insert(names, name)
	end
	table.sort(names, function(a, b)
		local first, second = scenes[a].Size[2], scenes[b].Size[2]
		return if first == second then a < b else first > second
	end)

	local pages: { { Cell } } = { {} }
	local x, y, height = 0, 0, 0
	for _, name in names do
		local size = scenes[name].Size
		if x + size[1] * 2 > PAGE.X then
			x, y, height = 0, y + height, 0
		end
		if y + size[2] > PAGE.Y then
			table.insert(pages, {})
			x, y, height = 0, 0, 0
		end
		table.insert(pages[#pages], { Name = name, X = x, Y = y, Width = size[1], Height = size[2] })
		x += size[1] * 2
		height = math.max(height, size[2])
	end

	return pages
end

local function render(scene: Scene, target: Frame)
	if scene.Story then
		local story = require(kit.Stories[`{scene.Story}.story`])
		local values = {}
		for name, control in story.controls do
			values[name] = control.ControlValue
		end
		story.render({ target = target, converted = story.controls, controls = values, subscribe = nothing })
		return
	end

	fluid.root(function()
		previewStory(nil, scene.Build).Parent = target
	end)
end

local Previews = {}

--- Shows a page and returns where each preview is on it, or nil when there is no such page.
function Previews.show(index: number): ({ Cell }?, { string })
	local old = StarterGui:FindFirstChild("PreviewCapture")
	if old then
		old:Destroy()
	end

	local page = layout()[index]
	if not page then
		return nil, {}
	end

	local gui = Instance.new("ScreenGui")
	gui.Name = "PreviewCapture"
	gui.IgnoreGuiInset = true
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.DisplayOrder = 10000
	gui.Parent = StarterGui

	local errors = {}
	for _, cell in page do
		local target = Instance.new("Frame")
		target.Name = cell.Name
		target.Position = UDim2.fromOffset(cell.X, cell.Y)
		target.Size = UDim2.fromOffset(cell.Width * 2, cell.Height)
		target.ClipsDescendants = true
		target.BorderSizePixel = 0
		target.Parent = gui

		CoreGui:SetAttribute(FORCED, scenes[cell.Name].Open)
		local success, message = pcall(render, scenes[cell.Name], target)
		CoreGui:SetAttribute(FORCED, nil)
		if not success then
			table.insert(errors, `{cell.Name}: {message}`)
		end
	end

	task.wait(1.5)
	return page, errors
end

return Previews
