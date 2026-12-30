# Ark resident sound map (candidate)

| Runtime species | New candidate | Suggested behavior |
|---|---|---|
| elephant_a, elephant_b | p03.animal.elephant | Gentle rumble when near; 24–45 s per species |
| giraffe_a, giraffe_b | p03.animal.giraffe | Very occasional quiet hum/snort; 45–80 s |
| zebra_a, zebra_b | p03.animal.zebra | Brief contact call; 22–40 s |
| lion_male, lioness | p03.animal.lion | Soft grunt only, low level; 35–65 s |
| donkey | p03.animal.donkey | Short call; 25–50 s |
| tortoise | p03.animal.tortoise | Quiet straw/step movement, only when a model moves; never a vocal call |
| chicken | p03.animal.chicken | Gentle cluck; 18–35 s |
| duck | p03.animal.duck | Gentle quack; 18–35 s |

Suggested tuning, not measurements: one ambient resident call at a time, use actual distance from child (not camera) and same deck, nearest pen only, max audible radius ~7 m, gently attenuate from 2 m. Never trigger on every movement or every frame. Use species-level shared cooldowns for pairs. Reset/cancel on deck/scene/modal exit. Keep voices dominant; duck or delay calls during narration. Suggested gain starting point 0.20–0.35 of the SFX master, lion/tortoise quieter. In calmer flood setting, reduce or suppress additional calls while the rain/comfort dialogue plays. Never load all resident audio at boot; lazily preload just nearby short clips, dispose/reuse buffers in the existing audio engine.

Generated AI audio is not independently species-verified or field-recorded. It must be heard before enabling to check that recognizable calls match the intended animal, the gentle mood is appropriate, and noise or stray sounds aren't present. The giraffe and tortoise entries are especially subtle. If inaccurate or distracting leave the sound disabled; silence is preferable to a wrong call. No changes to existing music or SFX.
