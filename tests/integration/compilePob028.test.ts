/**
 * What PoB 0.28 and the PoE2 1.0 tree changed for a plan, each compiled as PoB calculates it:
 * - a quest reward is a node that links to nothing, costs no point (`isFreeAllocate`) and may offer several options
 *   (`isMultipleChoiceVariant`, saved as `<VariantOverride>`);
 * - PoB takes over a plan group for a skill an item gives (compileGrantedQuality.test.ts has two stages with other wands);
 * - custom modifiers are `<CustomModifierBlock>`s, not the `customMods` input.
 * In process and engine-required. The plan is `tests/fixtures/plans/base-implicits`' first stage (a level 80 Titan with a
 * Hardwood Spear, which gives Spear Throw) with two quest rewards, and a Spear Throw group before the main one.
 */
import fs from 'fs';
import path from 'path';
import { afterAll, beforeAll, expect, it } from '@jest/globals';
import { engineDescribe } from '../helpers/engine';
import { startSessionFixture, type SessionFixture } from '../helpers/engineSession';
import { parsePobXml } from '../../src/services/readBack';

const FIXTURE = path.resolve(__dirname, '..', 'fixtures', 'plans', 'base-implicits', 'plan.json');
const ENGINE_TIMEOUT = 300_000;
const MANA_REWARD = 9654; // Eye of Hinekora: 5% increased maximum Mana
const CHOICE_REWARD = 7855; // Tattoo of Ngamahu
const STRENGTH = 28411; // +5 to Strength
const FIRE = 47471; // +5% to Fire Resistance

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

engineDescribe('a plan on PoB 0.28 and the 1.0 tree', () => {
  let f: SessionFixture;
  let normalNodes: number;

  /** The fixture's first stage with `rewards` in its tree, as a plan in a fresh run folder. */
  async function run(slug: string, rewards: number[], variantChoices?: Json[]): Promise<{ abs: string; planPath: string }> {
    const plan = JSON.parse(fs.readFileSync(FIXTURE, 'utf8')) as Json;
    const [stage] = plan.stages;
    plan.stages = [stage];
    normalNodes = stage.tree.nodes.length;
    stage.tree.nodes = [...stage.tree.nodes, ...rewards];
    if (variantChoices) stage.tree.variantChoices = variantChoices;
    const [main] = stage.skills.groups;
    const spearThrow = {
      ...main, label: 'Spear Throw', role: 'utility', weaponSet: 1,
      gems: [{ name: 'Spear Throw', level: 1, quality: 0, enabled: true }, main.gems[1]],
    };
    stage.skills.groups = [spearThrow, main];
    stage.skills.main.group = 2;
    stage.skills.rolledGroup = 2;
    const made = await f.call('guide_run', { new_run: slug });
    const abs = /^Created run folder (.+)$/m.exec(made.text)![1];
    const planPath = /^plan_path for this run: (\S+)$/m.exec(made.text)![1];
    fs.writeFileSync(path.join(f.guides, planPath), JSON.stringify(plan));
    return { abs, planPath };
  }

  async function compiled(slug: string, rewards: number[], choices?: Json[]): Promise<{ stage: Json; xml: string }> {
    const { abs, planPath } = await run(slug, rewards, choices);
    const out = await f.call('compile_plan', { plan_path: planPath, measure_only: true });
    expect(out).toMatchObject({ isError: false });
    const record = JSON.parse(fs.readFileSync(path.join(abs, 'compile-record.json'), 'utf8')) as Json;
    return { stage: record.stages.bare, xml: fs.readFileSync(path.join(abs, 'compiled-build.xml'), 'utf8') };
  }

  beforeAll(async () => {
    f = await startSessionFixture({ testActions: true });
  }, ENGINE_TIMEOUT);
  afterAll(async () => f?.close(), 60_000);

  it('compiles them unconnected, with the chosen option, at no point', async () => {
    const without = await compiled('none', []);
    const fire = await compiled('fire', [MANA_REWARD, CHOICE_REWARD], [{ node: CHOICE_REWARD, effectId: FIRE }]);
    const strength = await compiled('strength', [CHOICE_REWARD], [{ node: CHOICE_REWARD, effectId: STRENGTH }]);
    expect(fire.stage.outputs.Mana).toBeGreaterThan(without.stage.outputs.Mana);
    expect(fire.stage.outputs.FireResistTotal - without.stage.outputs.FireResistTotal).toBe(5);
    expect(strength.stage.outputs.FireResistTotal).toBe(without.stage.outputs.FireResistTotal);
    expect(strength.stage.outputs.Str - without.stage.outputs.Str).toBe(5);
    expect(parsePobXml(fire.xml).specs[0].variants).toEqual(new Map([[CHOICE_REWARD, FIRE]]));

    // node power counts the points spent, not the rewards, and never offers one as a move.
    fs.writeFileSync(path.join(f.builds, 'fire.xml'), fire.xml);
    await f.call('lua_load_build', { build_name: 'fire.xml' });
    const power = await f.call('get_node_power', { stats: ['Mana'], max_distance: 1, limit: 30 });
    expect(power.text).toMatch(new RegExp(`of ${normalNodes} points give nothing alone`));
    expect(power.text).not.toMatch(/Boon|Tattoo|Eye of Hinekora/);
  }, ENGINE_TIMEOUT);

  it("measures the plan's main group though PoB takes the granted skill's group over", async () => {
    const { stage, xml } = await compiled('main', []);
    const main = Object.entries(stage.skillOutputs as Json).filter(([key]) => key.startsWith('g2s1p'));
    expect(main.map(([, e]) => e.skill)).toContain('Rapid Assault');
    expect(stage.outputs.TotalDPS).toBeGreaterThan(0);
    expect(main.map(([, e]) => e.fields.TotalDPS)).toContain(stage.outputs.TotalDPS);
    expect(xml).toMatch(/mainSocketGroup="2"/);
  }, ENGINE_TIMEOUT);

  it('writes custom modifiers as PoB keeps them, through set_config and through a file', async () => {
    await f.call('lua_load_build', { build_name: 'grenadator.xml' });
    expect(await f.call('set_config', { config_name: 'customMods', value: '+50 to Strength\n+7 to Dexterity' })).toMatchObject({ isError: false });
    expect((await f.call('get_config')).text).toContain('+50 to Strength');
    await f.call('lua_save_build', { build_name: 'custom.xml' });
    const xml = fs.readFileSync(path.join(f.builds, 'custom.xml'), 'utf8');
    expect(xml).toContain('<CustomModifierBlock');
    expect(parsePobXml(xml).configSets[0].typed.get('customMods')).toBe('+50 to Strength\n+7 to Dexterity');
  }, ENGINE_TIMEOUT);

  it('refuses a reward with options and no choice, naming each option, and an option it does not have', async () => {
    const none = await run('no-choice', [CHOICE_REWARD]);
    const refused = await f.call('guide_run', { validate: none.planPath });
    expect(refused.isError).toBe(true);
    expect(refused.text).toMatch(/node 7855 \(Tattoo of Ngamahu\) has no variant choice/);
    expect(refused.text).toContain(`${STRENGTH} Strength Tattoo of Ngamahu (+5 to Strength); ${FIRE} Fire Tattoo of Ngamahu`);
    const wrong = await run('wrong-choice', [CHOICE_REWARD], [{ node: CHOICE_REWARD, effectId: 1 }]);
    expect((await f.call('guide_run', { validate: wrong.planPath })).text).toMatch(/has no option 1: choose 28411/);
  }, ENGINE_TIMEOUT);
});
