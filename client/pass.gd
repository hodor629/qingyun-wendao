extends Node2D

const FONT = preload("res://song.otf")
const PORTRAITS = preload("res://art/friends.webp")
const MEDITATE = preload("res://art/lotus.webp")
const GOLD = Color("ffe2a3")
const IVORY = Color("fff2d6")
const INK = Color("0a1b26ed")
const HERBS = [880, 1430, 1980]
const HOUSE = 415
const DOCTOR = 2490
const SAVE = "user://journey.json"
const REACH = 115.0

@onready var player: CharacterBody2D = $Player
@onready var body: Sprite2D = $Player/Body
@onready var ui: Control = $HUD/Interface
@onready var trail: Node2D = $Trail
var picked := 0
var pressed_flower := false
var choice := ""
var stage := 0
var read_only := false
var destination := -1.0
var walking_time := 0.0
var clock := 0.0
var saved_x := 410.0
var focus_place := -1
var title: Label
var status: Label
var goal: Label
var prompt: Button
var message: Label
var conversation: Panel
var message_until := 0.0
var quiet := false
var approaching := -1
var petals := PackedVector3Array()
var markers: Dictionary = {}

func _ready() -> void:
 for pair in [["west",KEY_A,KEY_LEFT],["east",KEY_D,KEY_RIGHT],["use",KEY_E,KEY_SPACE],["rush",KEY_SHIFT],["screen",KEY_F11]]:
  if InputMap.has_action(pair[0]):
   continue
  InputMap.add_action(pair[0])
  for key in pair.slice(1):
   var event := InputEventKey.new()
   event.physical_keycode = key
   InputMap.action_add_event(pair[0],event)
 for i in 46:
  petals.append(Vector3(randf_range(0,3000),randf_range(0,720),randf_range(0.55,1.4)))
 trail.draw.connect(paint_trail)
 load_journey()
 $Player/Camera.reset_smoothing()
 build_ui()
 refresh()
 if read_only:
  tell("存档无法读取，已保留原文件。本次体验不会覆盖它。",10)

func style(color: Color, edge: Color) -> StyleBoxFlat:
 var box := StyleBoxFlat.new()
 box.bg_color=color
 box.border_color=edge
 box.set_border_width_all(1)
 box.set_corner_radius_all(5)
 return box

func panel(parent: Node, rect: Rect2) -> Panel:
 var item := Panel.new()
 item.position=rect.position
 item.size=rect.size
 item.add_theme_stylebox_override("panel",style(INK,Color("d6ad7177")))
 parent.add_child(item)
 return item

func label(parent: Node, text: String, rect: Rect2, size: int, color := IVORY) -> Label:
 var item := Label.new()
 item.text=text
 item.position=rect.position
 item.size=rect.size
 item.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
 item.add_theme_font_override("font",FONT)
 item.add_theme_font_size_override("font_size",size)
 item.add_theme_color_override("font_color",color)
 item.add_theme_color_override("font_shadow_color",Color("051320"))
 item.add_theme_constant_override("shadow_offset_y",2)
 parent.add_child(item)
 return item

func button(parent: Node, text: String, rect: Rect2, action: Callable) -> Button:
 var item := Button.new()
 item.text=text
 item.position=rect.position
 item.size=rect.size
 item.focus_mode=Control.FOCUS_NONE
 item.add_theme_font_override("font",FONT)
 item.add_theme_font_size_override("font_size",19)
 item.add_theme_color_override("font_color",GOLD)
 item.add_theme_stylebox_override("normal",style(INK,Color("e6bc75bb")))
 item.add_theme_stylebox_override("hover",style(Color("295054"),GOLD))
 item.add_theme_stylebox_override("pressed",style(Color("3c5656"),IVORY))
 item.pressed.connect(action)
 parent.add_child(item)
 return item

func build_ui() -> void:
 var header := panel(ui,Rect2(28,26,342,106))
 label(header,"青 云 问 道    /    云州 · 松风岭",Rect2(20,9,310,30),17,GOLD)
 title=label(header,"",Rect2(18,39,320,55),33)
 var bag := panel(ui,Rect2(866,26,263,49))
 status=label(bag,"",Rect2(0,0,263,49),18)
 status.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 button(ui,"全屏  F11",Rect2(1140,26,112,49),toggle_screen)
 var footer := panel(ui,Rect2(28,604,1224,90))
 goal=label(footer,"",Rect2(22,6,890,43),22,GOLD)
 label(footer,"A / D  移动     Shift  疾行     E  交互     鼠标点击前往     Esc  返回",Rect2(22,48,890,30),16)
 prompt=button(footer,"",Rect2(958,20,242,50),interact)
 message=label(ui,"",Rect2(170,150,940,46),23)
 message.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 message.add_theme_constant_override("outline_size",8)
 message.add_theme_color_override("font_outline_color",Color("0b1a23bf"))
 for x in [HOUSE,880,1430,1980,DOCTOR]:
  var caption := "松风洞府" if x==HOUSE else "温照雪" if x==DOCTOR else "月露草"
  var y := 262 if x==HOUSE or x==DOCTOR else 388
  markers[x]=button(trail,caption,Rect2(x-62,y,124,38),travel.bind(x))
 conversation=panel(ui,Rect2(140,387,1000,290))
 conversation.hide()

func toggle_screen() -> void:
 var full := DisplayServer.window_get_mode()==DisplayServer.WINDOW_MODE_FULLSCREEN
 DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if full else DisplayServer.WINDOW_MODE_FULLSCREEN)

func travel(x: int) -> void:
 if conversation.visible:
  return
 approaching=x
 destination=x if x!=DOCTOR else DOCTOR-94

func _unhandled_input(event: InputEvent) -> void:
 if event.is_action_pressed("screen"):
  toggle_screen()
 elif event.is_action_pressed("ui_cancel"):
  if conversation.visible:
   close_dialog()
  else:
   pause_menu()
 elif conversation.visible and event is InputEventKey and event.pressed and not event.echo:
  var index: int=event.keycode-KEY_1
  var options := conversation.get_children().filter(func(n):return n is Button and not n.is_queued_for_deletion())
  if index>=0 and index<options.size():
   options[index].pressed.emit()
 elif not conversation.visible:
  if event.is_action_pressed("use"):
   interact()
  elif event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT:
   var pos := get_global_mouse_position()
   for x in markers:
    if markers[x].visible and absf(pos.x-x)<64 and pos.y>280 and pos.y<545:
     travel(x)
     return
   approaching=-1
   destination=clampf(pos.x,130,2800)

func _physics_process(delta: float) -> void:
 if conversation.visible:
  return
 var axis := Input.get_axis("west","east")
 if axis!=0:
  destination=-1
  approaching=-1
 elif destination>=0:
  var distance := destination-player.position.x
  if absf(distance)<7:
   destination=-1
   var arrived := approaching
   approaching=-1
   if arrived>=0:
    interact()
    return
  else:
   axis=signf(distance)
 var speed := 405.0 if Input.is_action_pressed("rush") else 245.0
 player.velocity.x=axis*speed
 player.move_and_slide()
 player.position.x=clampf(player.position.x,130,2800)
 if axis!=0:
  body.flip_h=axis<0
  walking_time+=delta*speed/23.0
  body.frame=int(walking_time)%6
 else:
  body.frame=1
  if absf(saved_x-player.position.x)>12:
   save_journey()
 var near := -1
 for x in markers:
  if markers[x].visible and absf(player.position.x-x)<=REACH:
   near=x
 if near!=focus_place:
  focus_place=near
  update_prompt()

func _process(delta: float) -> void:
 clock+=delta
 trail.queue_redraw()
 if clock>message_until:
  message.text=""

func paint_trail() -> void:
 for x in [int(player.position.x),DOCTOR]:
  trail.draw_set_transform(Vector2(x,502),0,Vector2(1,0.19))
  trail.draw_circle(Vector2.ZERO,55,Color("14253366"))
 trail.draw_set_transform(Vector2.ZERO)
 for point in petals:
  var x := fposmod(point.x-clock*28*point.z+sin(point.y+clock)*14,3000)
  var y := fposmod(point.y+clock*26*point.z,720)
  var c := Color("ffd8c6ce") if x<1400 else Color("f79755df")
  trail.draw_line(Vector2(x,y),Vector2(x+6*sin(clock+point.x),y+3),c,2.6,true)
 for i in HERBS.size():
  if picked & (1<<i):
   continue
  var base := Vector2(HERBS[i],478)
  for j in 5:
   var tip := base+Vector2(0,-32).rotated((j-2)*0.54+0.1*sin(clock))
   trail.draw_line(base,tip,Color("23553d"),5,true)
   trail.draw_line(base,tip,Color("a6eea3"),2,true)
   trail.draw_circle(tip,4,Color("feffbc"))
  for j in 9:
   var p := base+Vector2(30*sin(j*4+clock),-fposmod(j*13+clock*20,56))
   trail.draw_circle(p,2,Color("fff6ac"))

func count_herbs() -> int:
 return (picked&1)+((picked>>1)&1)+((picked>>2)&1)

func refresh() -> void:
 for i in HERBS.size():
  markers[HERBS[i]].visible=not (picked & (1<<i))
 var stock := count_herbs()-int(choice=="give") if stage==0 else 0
 var rank := "炼气一层" if stage==0 else "炼气二层"
 status.text="%s    ·    月露草  %d" % [rank,stock]
 if stage==2:
  title.text="山 中 余 韵"
  goal.text="初遇已毕  ·  可自由漫步，按 Esc 查看所得或重游"
 elif stage==1:
  title.text="次 日 晨 光"
  goal.text="重返东边的枫亭，看看温照雪留下了什么    →"
 elif choice!="":
  title.text="归 山 问 道"
  goal.text="←    回到西边的松风洞府，入定突破"
 elif count_herbs()>=2:
  title.text="枫 亭 之 约"
  goal.text="前往东边的枫亭，与温照雪交谈    →"
 else:
  title.text="松 风 初 遇"
  goal.text="沿山路向东采集月露草    %d / 2    →" % count_herbs()
 update_prompt()

func update_prompt() -> void:
 prompt.visible=focus_place>=0 and markers[focus_place].visible
 if prompt.visible:
  prompt.text="E   ·   "+("入洞府" if focus_place==HOUSE else "与温照雪交谈" if focus_place==DOCTOR else "采月露草")

func tell(line: String, seconds := 3.0) -> void:
 message.text=line
 message_until=clock+seconds

func chime(hz: float) -> void:
 if quiet:
  return
 var sample := AudioStreamWAV.new()
 sample.format=AudioStreamWAV.FORMAT_16_BITS
 sample.mix_rate=22050
 var bytes := PackedByteArray()
 bytes.resize(22050)
 for i in 11025:
  var t := float(i)/22050
  var tone := sin(TAU*hz*t)+0.35*sin(TAU*hz*2.01*t)
  bytes.encode_s16(i*2,int(7400*tone*exp(-9*t)*minf(1,t*90)))
 sample.data=bytes
 $Chime.stream=sample
 $Chime.play()

func interact() -> void:
 if conversation.visible:
  return
 destination=-1
 approaching=-1
 if focus_place==HOUSE:
  if stage==0 and choice!="":
   show_dialog("松风洞府","松风拂过案头，月露草的清香渐渐散开。\n一夜入定后，你将踏入炼气二层。",["入定一夜","再等等"],[rest,close_dialog],false)
  else:
   show_dialog("松风洞府","一盏残茶，一卷药经。石案上刻着一句话：\n“月露生于石灯下。独服可通脉，与人分享，或有别缘。”",["继续上路"],[close_dialog],false)
 elif focus_place==DOCTOR:
  visit()
 elif focus_place in HERBS:
  var bit := 1<<HERBS.find(focus_place)
  if not (picked&bit):
   picked|=bit
   chime(660+55*count_herbs())
   tell("月露草  +1" if stage==0 else "草叶上还留着昨日的露水。")
   refresh()
   save_journey()
 else:
  tell("靠近石灯、洞府或枫亭，按 E 互动。")

func visit() -> void:
 if stage==2:
  ending()
 elif stage==1:
  stage=2
  refresh()
  save_journey()
  ending()
 elif choice!="":
  tell("温照雪指向西边：趁药性还在，早些回去吧。")
 elif count_herbs()<2:
  show_dialog("温照雪","“你也是来采月露草的？西边三盏石灯旁都有。\n先采两株再来吧，别误了你自己的修行。”",["回去采药"],[close_dialog])
 else:
  show_dialog("温照雪","“我师父旧伤发作，缺一株月露草。你若只剩一株，\n便留给自己。这条山路，我再走一趟就是。”",["匀她一株","留下自用","容我想想"],[decide.bind("give"),decide.bind("keep"),close_dialog])

func decide(answer: String) -> void:
 choice=answer
 close_dialog()
 refresh()
 save_journey()
 tell("她接过药草，把你的名字写在药匣底下。" if choice=="give" else "她点了点头，独自往山下走去。")

func rest() -> void:
 pressed_flower=count_herbs()==3
 stage=1
 picked=7
 close_dialog()
 refresh()
 save_journey()
 chime(880)
 tell("一夜松风  ·  炼气二层",4)
 var fade := ColorRect.new()
 fade.color=Color("081423")
 fade.size=Vector2(1280,720)
 fade.mouse_filter=Control.MOUSE_FILTER_IGNORE
 ui.add_child(fade)
 var tween := create_tween()
 tween.tween_property(fade,"modulate:a",0.0,1.25)
 tween.tween_callback(fade.queue_free)

func ending() -> void:
 var line := "她将一只药囊放进你手中。“师父醒了。\n药匣底下的名字，我会记一辈子。”\n所得  ·  温氏药囊"
 if choice=="keep":
  line="她的鞋底沾满泥。“昨夜绕了远路，幸好赶上了。”\n她摊开手绘的山路，与你交换采药心得。\n所得  ·  枫岭小径图"
 if pressed_flower:
  line+="　·　隐赠：月露花笺"
 show_dialog("枫亭再会",line,["收下，继续游历","重游此章"],[close_dialog,confirm_restart])

func pause_menu() -> void:
 var info := "进度随行动自动保存。\nA / D 或方向键移动，按住 Shift 疾行，点击地标也可前往。"
 if stage==2:
  info="初遇已毕  ·  "+("温氏药囊" if choice=="give" else "枫岭小径图")
  if pressed_flower:
   info+="　·　月露花笺"
 if read_only:
  info="存档无法读取，原文件已保留。当前处于只读模式。"
 show_dialog("松风初遇",info,["继续","开启音效" if quiet else "关闭音效","重游此章","退出"],[close_dialog,toggle_sound,confirm_restart,leave],false)

func toggle_sound() -> void:
 quiet=not quiet
 close_dialog()
 save_journey()
 chime(523)

func confirm_restart() -> void:
 show_dialog("重游此章","重游会清除本章进度，重新从洞府出发。",["保留进度","确认重游"],[close_dialog,restart],false)

func restart() -> void:
 choice=""
 stage=0
 picked=0
 pressed_flower=false
 player.position.x=410
 body.flip_h=false
 $Player/Camera.reset_smoothing()
 focus_place=-1
 close_dialog()
 refresh()
 save_journey()

func leave() -> void:
 save_journey()
 get_tree().quit()

func close_dialog() -> void:
 conversation.hide()
 for child in conversation.get_children():
  child.queue_free()
 goal.get_parent().show()

func show_dialog(who: String, line: String, options: Array, actions: Array, doctor := true) -> void:
 close_dialog()
 destination=-1
 approaching=-1
 body.frame=1
 message.text=""
 goal.get_parent().hide()
 conversation.show()
 var portrait := TextureRect.new()
 if doctor:
  var image := AtlasTexture.new()
  image.atlas=PORTRAITS
  image.region=Rect2(0,0,350,510)
  portrait.texture=image
 else:
  portrait.texture=MEDITATE
 portrait.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
 portrait.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
 portrait.position=Vector2(16,12)
 portrait.size=Vector2(190,265)
 conversation.add_child(portrait)
 label(conversation,who,Rect2(235,18,720,48),29,GOLD)
 var words := label(conversation,line,Rect2(235,72,730,120),21)
 words.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 for i in options.size():
  button(conversation,str(i+1)+"  "+options[i],Rect2(235+180*i,214,162,49),actions[i])

func load_journey() -> void:
 for path in [SAVE,SAVE+".bak"]:
  if not FileAccess.file_exists(path):
   continue
  var data=JSON.parse_string(FileAccess.get_file_as_string(path))
  if not data is Dictionary or data.get("version")!=1:
   read_only=true
   continue
  if data.get("choice") not in ["","give","keep"] or data.get("stage") not in [0.0,1.0,2.0]:
   read_only=true
   continue
  if typeof(data.get("picked")) not in [TYPE_FLOAT,TYPE_INT] or typeof(data.get("x")) not in [TYPE_FLOAT,TYPE_INT]:
   read_only=true
   continue
  if data.picked<0 or data.picked>7 or floor(data.picked)!=data.picked or (data.stage>0 and data.choice==""):
   read_only=true
   continue
  choice=data.choice
  stage=int(data.stage)
  picked=clampi(int(data.picked),0,7)
  pressed_flower=data.get("flower",false)==true
  quiet=data.get("quiet",false)==true
  saved_x=clampf(data.x,130,2800)
  player.position.x=saved_x
  return

func save_journey() -> void:
 if read_only:
  return
 var data := {"version":1,"flower":pressed_flower,"picked":picked,"choice":choice,"stage":stage,"x":player.position.x,"quiet":quiet}
 var file := FileAccess.open(SAVE+".tmp",FileAccess.WRITE)
 if file==null:
  tell("存档写入失败，请检查磁盘空间。")
  return
 file.store_string(JSON.stringify(data))
 file.flush()
 var ok := file.get_error()==OK
 file.close()
 var dir := DirAccess.open("user://")
 if not ok or (FileAccess.file_exists(SAVE) and dir.rename("journey.json","journey.json.bak")!=OK):
  tell("存档失败，已保留上次进度。")
  return
 if dir.rename("journey.json.tmp","journey.json")!=OK:
  dir.rename("journey.json.bak","journey.json")
  tell("存档失败，已保留上次进度。")
  return
 saved_x=player.position.x

func _exit_tree() -> void:
 $Chime.stop()
 $Chime.stream=null

func _notification(what: int) -> void:
 if what==NOTIFICATION_WM_CLOSE_REQUEST and is_node_ready():
  save_journey()
