# Generates player_seeker_frames.tres (SpriteFrames) from Seeker_Void sheets.
# Read-only generator; outputs to src/Gameplay/player/.

$ErrorActionPreference = "Stop"
$root = "e:\gameCreate\GameGodot\Realm_Guradian\realm-guardian_game"

$idle = "res://assets/sprites/Character/Seeker_Void_Idle_30x30_24f.png"
$run  = "res://assets/sprites/Character/Seeker_Void_Run_30x30_10f.png"
$jump = "res://assets/sprites/Character/Seeker_Void_JumpFall_30x30_28f.png"
$atk  = "res://assets/sprites/Character/Seeker_Void_Attack1_90x50_8f.png"

$subs  = New-Object System.Text.StringBuilder
$frames = @{}

function Add-Anim([string]$key, [string]$texId, [int]$count, [int]$fw, [int]$fh) {
    $sb = New-Object System.Text.StringBuilder
    for ($i = 0; $i -lt $count; $i++) {
        $sid = "{0}_{1}" -f $key, $i
        [void]$script:subs.AppendLine('[sub_resource type="AtlasTexture" id="' + $sid + '"]')
        [void]$script:subs.AppendLine('atlas = ExtResource("' + $texId + '")')
        [void]$script:subs.AppendLine('region = Rect2(' + ($i * $fw) + ', 0, ' + $fw + ', ' + $fh + ')')
        [void]$script:subs.AppendLine('')
        $sep = ','
        if ($i -eq $count - 1) { $sep = '' }
        [void]$sb.AppendLine('{"duration": 1.0, "texture": SubResource("' + $sid + '")}' + $sep)
    }
    $script:frames[$key] = $sb.ToString()
}

Add-Anim 'idle' 'tex_idle' 24 30 30
Add-Anim 'run'  'tex_run'  10 30 30
Add-Anim 'jump' 'tex_jump' 28 30 30
Add-Anim 'atk'  'tex_atk'   8 90 50

$out = New-Object System.Text.StringBuilder
[void]$out.AppendLine('[gd_resource type="SpriteFrames" load_steps=80 format=3]')
[void]$out.AppendLine('')
[void]$out.AppendLine('[ext_resource type="Texture2D" path="' + $idle + '" id="tex_idle"]')
[void]$out.AppendLine('[ext_resource type="Texture2D" path="' + $run + '" id="tex_run"]')
[void]$out.AppendLine('[ext_resource type="Texture2D" path="' + $jump + '" id="tex_jump"]')
[void]$out.AppendLine('[ext_resource type="Texture2D" path="' + $atk + '" id="tex_atk"]')
[void]$out.AppendLine('')
[void]$out.Append($subs.ToString())
[void]$out.AppendLine('[resource]')
[void]$out.AppendLine('animations = [{')
[void]$out.AppendLine('"frames": [')
[void]$out.Append($frames['idle'])
[void]$out.AppendLine('],')
[void]$out.AppendLine('"loop": true,')
[void]$out.AppendLine('"name": &"idle",')
[void]$out.AppendLine('"speed": 8.0')
[void]$out.AppendLine('},{')
[void]$out.AppendLine('"frames": [')
[void]$out.Append($frames['run'])
[void]$out.AppendLine('],')
[void]$out.AppendLine('"loop": true,')
[void]$out.AppendLine('"name": &"run",')
[void]$out.AppendLine('"speed": 12.0')
[void]$out.AppendLine('},{')
[void]$out.AppendLine('"frames": [')
[void]$out.Append($frames['jump'])
[void]$out.AppendLine('],')
[void]$out.AppendLine('"loop": true,')
[void]$out.AppendLine('"name": &"jump",')
[void]$out.AppendLine('"speed": 14.0')
[void]$out.AppendLine('},{')
[void]$out.AppendLine('"frames": [')
[void]$out.Append($frames['atk'])
[void]$out.AppendLine('],')
[void]$out.AppendLine('"loop": false,')
[void]$out.AppendLine('"name": &"attack",')
[void]$out.AppendLine('"speed": 15.0')
[void]$out.AppendLine('}]')

$dest = Join-Path $root "src\Gameplay\player\player_seeker_frames.tres"
[IO.File]::WriteAllText($dest, $out.ToString(), [Text.UTF8Encoding]::new($false))
Write-Output ("written: " + (Get-Item $dest).Length + " bytes")
