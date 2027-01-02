-- The secret ones: the Vanitas Remnant and the Unknown.

Fight.bosses.b12ex00 = {      -- The Vanitas Remnant
    attacks = {
        combo = "SuccessionAttack", thrown_blades = "DisCharge", dark_firaga = "DarkFiraga",
        dark_thundaga = "DarkThundaga", dark_splicer = "DarkSplicer1", dark_axis = "DarkAxis",
        dark_cannon = "DarkCannon", falling_strike = "WarpAttack2", shadow_dive = "ShadowDiving",
        clone_burst = "CloneBurst", dark_fang = "DarkFang", spinning_rush = "SpinRushAttack",
    },
    answers = {guard = "Defense", feint = "Feint", cartwheel = "Cartwheel", jump_back = "BackhandsSpringJump"},
    quiet = {"Idling", "Search1", "Search2", "TargetMove", "TargetLastRecordedPosMove", "Wander"},
    idle = "Idling",
    motions = {idle = "010", run = "040", combo = "300"},
    shots = {
        dark_firaga = {effect = "b032_DFG_BLT0_0", hit = "b032_DFG_HIT0_0", attack = 11},
        dark_shot = {effect = "b032_SDD_BLT0_0", hit = "B032_DFG_HIT0_0", attack = 20, size = 0.3},
    },
    voices = 105,
    ready = function(self)
        self.stack:clear()
        self.stack:push("Idling")
    end,
    mend = function(states)
        comes_up_with_the_hosts(states.ShadowDiving)
    end,
}

Fight.bosses.b01ex00 = {      -- The Unknown
    attacks = {
        combo = "KonbAttack", dancing_combo = "DansingAttack", rush = "RashAttack",
        cross_blades = "CrossAttack", whip = "Whip_Rush", lasers = "Random_Laser",
        bind = "Restraint_Death", photon_charge = "Photoncharge", vanish = "Banishu",
        mega_flare = "MegaFlare", rising_storm = "RaisingStorm", meteor = "Meteor", tornado = "Tornado",
        stop_time = "TimeSlip",
    },
    answers = {guard = "Guard", warp = "OutMoveWorp"},
    quiet = {"BattleIdling", "MoveCheck", "Approache"},
    idle = "BattleIdling",
    motions = {idle = "011", walk = "030", run = "040"},
    shots = {
        mega_flare = {effect = "M_HI_MEF_BLT0_0", hit = "M_HI_MEF_HIT0_0", file = "m_hi_mef_00", attack = 6},
        meteor = {effect = "M_HI_MET_BLT0_0", hit = "M_HI_MET_HIT1_0", file = "m_hi_met_00", attack = 8},
    },
    ready = function(self, state)
        self.stack:clear()
        self.stack:push("BattleIdling")
        self:SetNextAttackID(state)
    end,
    mend = function(states)
        only_its_target_sees(states.Restraint_Death)
        -- He is gone from sight at the very end of this one, which a guest may not get to.
        local ends = states.Banishu.OnEndState
        function states.Banishu.OnEndState(self)
            ends(self)
            if network_guest(self) and not self.BanishuFlag then
                self:EnablePredator(true)
            end
        end
    end,
}
