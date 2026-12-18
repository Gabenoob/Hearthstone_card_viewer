import type { Card, Locale } from "../types"
import { MECHANIC_LABELS } from "../labels"
import { primaryText } from "./text"

type KeywordCopy = { zh: string; en: string; textZh: string; textEn: string }

const KEYWORDS: Record<string, KeywordCopy> = {
  BATTLECRY: {
    zh: "战吼",
    en: "Battlecry",
    textZh: "当你从手牌中使用这张牌时，触发一次效果。",
    textEn: "Does something when you play it from your hand.",
  },
  DEATHRATTLE: {
    zh: "亡语",
    en: "Deathrattle",
    textZh: "当这张牌死亡时，触发一次效果。",
    textEn: "Does something when it dies.",
  },
  TAUNT: {
    zh: "嘲讽",
    en: "Taunt",
    textZh: "敌人在攻击你的英雄之前，必须先攻击这个随从。",
    textEn: "Enemies must attack this minion.",
  },
  DIVINE_SHIELD: {
    zh: "圣盾",
    en: "Divine Shield",
    textZh: "抵消这个角色受到的第一次伤害。",
    textEn: "The first time this takes damage, ignore it.",
  },
  STEALTH: {
    zh: "潜行",
    en: "Stealth",
    textZh: "无法被攻击或被指定为目标，直到它发起攻击。",
    textEn: "Can't be attacked or targeted until it attacks.",
  },
  WINDFURY: {
    zh: "风怒",
    en: "Windfury",
    textZh: "每个回合可以攻击两次。",
    textEn: "Can attack twice each turn.",
  },
  CHARGE: {
    zh: "冲锋",
    en: "Charge",
    textZh: "可以立即攻击。",
    textEn: "Can attack immediately.",
  },
  RUSH: {
    zh: "突袭",
    en: "Rush",
    textZh: "可以立即攻击随从。",
    textEn: "Can attack minions immediately.",
  },
  LIFESTEAL: {
    zh: "吸血",
    en: "Lifesteal",
    textZh: "造成伤害时，为你的英雄恢复等量生命值。",
    textEn: "Damage dealt also heals your hero.",
  },
  POISONOUS: {
    zh: "剧毒",
    en: "Poisonous",
    textZh: "消灭任何受到该伤害的随从。",
    textEn: "Destroy any minion damaged by this.",
  },
  REBORN: {
    zh: "复生",
    en: "Reborn",
    textZh: "第一次死亡时复活，并具有 1 点生命值。",
    textEn: "The first time this dies, resurrect it with 1 Health.",
  },
  DISCOVER: {
    zh: "发现",
    en: "Discover",
    textZh: "从三张牌中选择一张，置入你的手牌。",
    textEn: "Choose one of three cards to put into your hand.",
  },
  SECRET: {
    zh: "奥秘",
    en: "Secret",
    textZh: "隐藏起来，直到对手的回合中发生指定情况，然后触发效果。",
    textEn: "Hidden until a condition is met on your opponent's turn.",
  },
  COMBO: {
    zh: "连击",
    en: "Combo",
    textZh: "如果你在本回合已经使用过其他牌，会额外触发效果。",
    textEn: "A bonus if you already played another card this turn.",
  },
  CHOOSE_ONE: {
    zh: "抉择",
    en: "Choose One",
    textZh: "从两个效果中选择一个。",
    textEn: "Choose one of two effects.",
  },
  OUTCAST: {
    zh: "流放",
    en: "Outcast",
    textZh: "从手牌最左边或最右边打出时，触发额外效果。",
    textEn: "A bonus when played from the leftmost or rightmost position in your hand.",
  },
  OVERLOAD: {
    zh: "过载",
    en: "Overload",
    textZh: "下个回合你的可用法力值减少相应点数。",
    textEn: "You have less Mana next turn.",
  },
  FREEZE: {
    zh: "冻结",
    en: "Freeze",
    textZh: "被冻结的角色会失去下一次攻击机会。",
    textEn: "Frozen characters lose their next attack.",
  },
  SILENCE: {
    zh: "沉默",
    en: "Silence",
    textZh: "移除所有卡牌描述和附加效果。",
    textEn: "Remove all card text and enchantments.",
  },
  TRADEABLE: {
    zh: "可交易",
    en: "Tradeable",
    textZh: "可以拖回牌库，消耗 1 点法力值并抽一张牌。",
    textEn: "Drag this into your deck to spend 1 Mana and draw a card.",
  },
  DREDGE: {
    zh: "探底",
    en: "Dredge",
    textZh: "查看牌库底的三张牌，把其中一张放到牌库顶。",
    textEn: "Look at the bottom three cards of your deck and put one on top.",
  },
  INFUSE: {
    zh: "注能",
    en: "Infuse",
    textZh: "这张牌在手上时，有友方随从死亡就会逐步升级。",
    textEn: "Upgrades in your hand after friendly minions die.",
  },
  FORGE: {
    zh: "锻造",
    en: "Forge",
    textZh: "可以拖向牌库，消耗 2 点法力值来强化这张牌。",
    textEn: "Drag this into your deck to spend 2 Mana and upgrade it.",
  },
  EXCAVATE: {
    zh: "发掘",
    en: "Excavate",
    textZh: "挖出一件越来越稀有的宝藏，稀有度到顶后会重置。",
    textEn: "Dig for an increasingly rare treasure. The rarity resets after the best one.",
  },
  MINIATURIZE: {
    zh: "微缩",
    en: "Miniaturize",
    textZh: "获得这张牌的一张 1 费 1/1 复制。",
    textEn: "Get a 1-Cost 1/1 copy of this.",
  },
  QUICKDRAW: {
    zh: "快枪",
    en: "Quickdraw",
    textZh: "如果这张牌是本回合才进入手牌，会有额外效果。",
    textEn: "A bonus if this entered your hand this turn.",
  },
  TITAN: {
    zh: "泰坦",
    en: "Titan",
    textZh: "点击泰坦不会直接攻击，而是从三个技能里选择一个。",
    textEn: "Clicking a Titan offers three abilities instead of attacking.",
  },
  OLD_GOD: {
    zh: "古神",
    en: "Old God",
    textZh:
      "一套牌只能放入一张。拥有四种强大技能，每场对战中每项只能使用一次；每回合（含打出当回合）最多可使用两项。全部技能使用完毕前无法攻击，用完后便可正常攻击。",
    textEn:
      "Include only one in your deck. Each has four powerful abilities usable once per game; you may use two per turn (including the turn it is played). It can't attack until all abilities are used.",
  },
  COLOSSAL: {
    zh: "巨型",
    en: "Colossal",
    textZh: "被召唤时，会同时召唤若干附属物。",
    textEn: "Summons extra appendages when this is summoned.",
  },
  MAGNETIC: {
    zh: "磁力",
    en: "Magnetic",
    textZh: "可以放在一个机械的左边，把两者合并成一个随从。",
    textEn: "Play this to the left of a Mech to merge them.",
  },
  ECHO: {
    zh: "回响",
    en: "Echo",
    textZh: "在打出这张牌的回合内可以反复使用，复制的费用不会低于 1。",
    textEn: "Repeatable the turn you play it. Copies cost at least 1.",
  },
  CORRUPT: {
    zh: "腐蚀",
    en: "Corrupt",
    textZh: "当它在手牌中时，打出一张费用更高的牌就会使它升级。",
    textEn: "Upgrades in hand after you play a higher-Cost card.",
  },
  FRENZY: {
    zh: "暴怒",
    en: "Frenzy",
    textZh: "这个随从第一次受到伤害并活下来时触发。",
    textEn: "A one-time effect after this survives damage for the first time.",
  },
  SPELLBURST: {
    zh: "法术迸发",
    en: "Spellburst",
    textZh: "在你施放一个法术之后触发一次。",
    textEn: "A one-time effect after you cast a spell.",
  },
  HONORABLE_KILL: {
    zh: "荣誉消灭",
    en: "Honorable Kill",
    textZh: "用刚好等于剩余生命值的伤害消灭目标时触发。",
    textEn: "Triggers when this deals exactly enough damage to kill a target.",
  },
  ELUSIVE: {
    zh: "扰魔",
    en: "Elusive",
    textZh: "无法被法术或英雄技能指定为目标。",
    textEn: "Can't be targeted by spells or Hero Powers.",
  },
  SPELLPOWER: {
    zh: "法术伤害",
    en: "Spell Damage",
    textZh: "你的法术造成的伤害提高。",
    textEn: "Your spells deal extra damage.",
  },
  INSPIRE: {
    zh: "激励",
    en: "Inspire",
    textZh: "在你使用英雄技能后触发。",
    textEn: "Does something after you use your Hero Power.",
  },
  OVERKILL: {
    zh: "超杀",
    en: "Overkill",
    textZh: "如果这张牌在你的回合造成了过量伤害，会有额外效果。",
    textEn: "A bonus when this deals more damage than needed on your turn.",
  },
  TWINSPELL: {
    zh: "双生法术",
    en: "Twinspell",
    textZh: "这个法术可以施放两次。",
    textEn: "Can be cast twice.",
  },
  QUEST: {
    zh: "任务",
    en: "Quest",
    textZh: "会出现在起始手牌中。完成后获得奖励。",
    textEn: "Starts in your hand. Complete it for a reward.",
  },
  SIDE_QUEST: {
    zh: "支线任务",
    en: "Sidequest",
    textZh: "完成后获得一个较小的奖励。",
    textEn: "Complete it for a smaller reward.",
  },
  START_OF_GAME_KEYWORD: {
    zh: "对战开始时",
    en: "Start of Game",
    textZh: "对战一开始就会生效。",
    textEn: "Does something before the first turn.",
  },
  CANT_ATTACK: {
    zh: "无法攻击",
    en: "Can't Attack",
    textZh: "这个角色不能进行攻击。",
    textEn: "This character can't attack.",
  },
  OVERHEAL: {
    zh: "过量治疗",
    en: "Overheal",
    textZh: "治疗量超过最大生命值时触发。",
    textEn: "Triggers when healing goes past full Health.",
  },
  MANATHIRST: {
    zh: "法力渴求",
    en: "Manathirst",
    textZh: "当你拥有足够的法力水晶时，这张牌会更强。",
    textEn: "Improves once you have enough Mana Crystals.",
  },
  GIGANTIFY: {
    zh: "扩大",
    en: "Gigantify",
    textZh: "获得这张牌的一张 8 费 8/8 复制。",
    textEn: "Get an 8-Cost 8/8 copy of this.",
  },
  STARSHIP_PIECE: {
    zh: "星舰组件",
    en: "Starship Piece",
    textZh: "死亡后，把属性值和效果留给你的星舰。",
    textEn: "When this dies, its stats and effects are added to your Starship.",
  },
  ENRAGED: {
    zh: "激怒",
    en: "Enrage",
    textZh: "受伤时获得额外效果。",
    textEn: "While damaged, this has a bonus.",
  },
  ADAPT: {
    zh: "进化",
    en: "Adapt",
    textZh: "从三项增益里选择一项。",
    textEn: "Choose one of three bonuses.",
  },
  JADE_GOLEM: {
    zh: "青玉魔像",
    en: "Jade Golem",
    textZh: "之后召唤的青玉魔像会在之前的基础上 +1/+1。",
    textEn: "Each Jade Golem you summon is +1/+1 bigger than the last.",
  },
  FABLED: {
    zh: "奇闻",
    en: "Fabled",
    textZh: "把这张主牌加入套牌时，会自动带上 2 张专属附属牌，这些附属牌也计入套牌张数。",
    textEn: "Adding this also adds 2 unique companion cards, and those companions count toward your deck size.",
  },
  FABLED_PLUS: {
    zh: "奇闻+",
    en: "Fabled+",
    textZh: "把这张主牌加入套牌时，会自动带上其余拉法姆；这些牌都计入套牌张数，且套牌上限变为 40。",
    textEn: "Adding this also adds the other Rafaams; all of them count toward your deck size, and your deck size becomes 40.",
  },
}

export type KeywordExplanation = { id: string; name: string; text: string }

export function explanationsFor(card: Card, locale: Locale): KeywordExplanation[] {
  const seen = new Set<string>()
  const out: KeywordExplanation[] = []
  const push = (id: string) => {
    if (seen.has(id)) return
    const copy = KEYWORDS[id]
    if (!copy) return
    seen.add(id)
    out.push({
      id,
      name: locale === "en" ? copy.en : copy.zh,
      text: locale === "en" ? copy.textEn : copy.textZh,
    })
  }
  const text = primaryText(card.text)
  if (/奇闻\s*\+/.test(text)) push("FABLED_PLUS")
  else if (/奇闻/.test(text) || /\bFabled\b/i.test(primaryText(card.textEn))) push("FABLED")
  if (/<b>古神<\/b>/.test(text) || /\bOld God\b/i.test(primaryText(card.textEn))) push("OLD_GOD")
  for (const mechanic of card.mechanics) {
    if (MECHANIC_LABELS[mechanic] || KEYWORDS[mechanic]) push(mechanic)
  }
  return out
}
