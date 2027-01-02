-- He waits and answers. From half his health on, he comes for you.
boss.health = 2500                -- for one player
boss.rest = 2                     -- seconds between his moves

-- How often each move, next to the others. These are the ones he has in the game...
boss.phase(100, { combo = 2, light_balls = { weight = 2, farther_than = 6 } })
-- ...and with them two of ours, which are below.
boss.phase(50, { combo = 2, rush = 1, Ambush = 2, Ring = 1, starts_with = "Ring" })
boss.at_health(20, "Ambush")      -- once, when he gets there

-- A strong hit makes him answer, half of the times. With the true, it does nothing to him.
boss.when_hit(function(me, hit)
    if hit.strong and me:chance(50) then
        return "counter", true
    end
end)

-- He vanishes and strikes from behind, twice.
boss.move("Ambush", function(me)
    me:unstoppable()
    for turn = 1, 2 do
        me:vanish()
        me:wait(0.7)
        me:appear_behind_player()
        me:play_and_wait("combo", 1.3)
    end
end)

-- Six balls of light around him, one after another. They wait, and then go for you.
boss.move("Ring", function(me)
    me:walk_to_player{ stop_at = 5, seconds = 2, animation = "run", speed = 6 }
    me:face_player()
    me:play("guard")
    for i = 0, 5 do
        me:shoot("light_ball", { angle = i * 60, forward = 2, delay = 1, homing = 3 })
        me:wait(0.1)
    end
    me:wait(1)
end)
