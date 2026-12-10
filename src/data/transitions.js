export const LIFE_TRANSITIONS = [
  {
    id: 'student-to-salaried',
    from: 'student',
    to: 'salaried',
    title: 'Student → First Full-Time Job',
    subtitle: 'Graduating into a steady paycheck without lifestyle inflation',
    profilePatch: {
      profession: 'salaried',
      incomeStability: 'steady',
      housing: 'rent',
    },
    checklist: [
      'Keep student-level living costs for the first 3–6 months to avoid instant lifestyle creep.',
      'Build your first 3-to-4 month Emergency Cushion in liquid cash.',
      'Automate a monthly savings/SIP transfer on payday before spending on Wants.',
      'If you have an Education Loan, set up auto-pay so it boosts your Finance Score as a Good Loan.',
    ],
    starterGoal: {
      name: 'First-Job 3-Month Emergency Fund',
      target: 3000,
      saved: 0,
      color: 'emerald',
    },
    starterHabit: {
      name: 'Save first on payday before upgrading lifestyle',
      category: 'finance',
    },
  },
  {
    id: 'student-to-freelance',
    from: 'student',
    to: 'freelancer',
    title: 'Student → Freelancer / Creator',
    subtitle: 'Turning skills into independent income with a smart safety buffer',
    profilePatch: {
      profession: 'freelancer',
      incomeStability: 'unstable',
    },
    checklist: [
      'Separate client earnings from personal spending — treat 20–25% of every invoice as Tax & Runway.',
      'Build a 6-month minimum survival runway so slow client months never cause panic.',
      'Keep software & tool subscriptions lean until recurring clients cover them.',
    ],
    starterGoal: {
      name: 'Freelance Starter Runway & Tax Jar',
      target: 2500,
      saved: 0,
      color: 'amber',
    },
    starterHabit: {
      name: 'Set aside 25% of every client payment for tax & buffer',
      category: 'finance',
    },
  },
  {
    id: 'salaried-to-freelance',
    from: 'salaried',
    to: 'freelancer',
    title: 'Working → Going Freelance',
    subtitle: 'Leaving a fixed paycheck for unstable income, rent & full independence',
    profilePatch: {
      profession: 'freelancer',
      incomeStability: 'unstable',
    },
    checklist: [
      'Target at least 6+ months of Survival Cost (Rent + Essentials + EMIs) before quitting.',
      'Create a dedicated Quarterly Tax Reserve jar so tax season never hits your emergency cash.',
      'Replace employer health insurance so a medical bill doesn’t wipe out your runway.',
      'Audit recurring subscriptions and trim non-essential fixed drains.',
    ],
    starterGoal: {
      name: '6-Month Freelance Leap Runway',
      target: 10000,
      saved: 0,
      color: 'emerald',
    },
    starterHabit: {
      name: 'Park 20% of every invoice into Tax & Runway reserve',
      category: 'finance',
    },
  },
  {
    id: 'salaried-to-jobless',
    from: 'salaried',
    to: 'jobless',
    title: 'Working → Between Jobs / Career Break',
    subtitle: 'Switching to guilt-free Survival Mode to stretch your runway',
    profilePatch: {
      profession: 'jobless',
      incomeStability: 'unstable',
    },
    checklist: [
      'Switch immediately to your Survival Budget (Essentials + Mandatory EMIs only; trim Wants to ≤10%).',
      'Pause non-essential subscriptions and automatic discretionary spends.',
      'Keep your Finance Score healthy by tracking daily survival discipline — paused investments won’t penalize you.',
      'Protect your credit score by keeping minimum EMIs on time.',
    ],
    starterGoal: {
      name: 'Protected Career-Break Runway',
      target: 6000,
      saved: 0,
      color: 'sky',
    },
    starterHabit: {
      name: 'Cook at home & protect emergency runway today',
      category: 'finance',
    },
  },
  {
    id: 'salaried-to-retired',
    from: 'salaried',
    to: 'retired',
    title: 'Working → Retired / Fixed-Income',
    subtitle: 'Shifting from accumulation to healthcare security & calm leisure',
    profilePatch: {
      profession: 'retired',
      incomeStability: 'steady',
      housing: 'family_home',
    },
    checklist: [
      'Lock in 7.5+ months of liquid cash so you never sell investments during a market dip.',
      'Clear any remaining high-interest Bad Loans before transitioning to fixed income.',
      'Ring-fence a dedicated Medical & Insurance Reserve separate from travel/leisure funds.',
    ],
    starterGoal: {
      name: 'Dedicated Medical & Healthcare Reserve',
      target: 10000,
      saved: 0,
      color: 'emerald',
    },
    starterHabit: {
      name: 'Review fixed-income draw & medical buffer monthly',
      category: 'finance',
    },
  },
  {
    id: 'freelance-to-salaried',
    from: 'freelancer',
    to: 'salaried',
    title: 'Freelancer → Full-Time Salaried',
    subtitle: 'Returning to steady paychecks with lower runway pressure',
    profilePatch: {
      profession: 'salaried',
      incomeStability: 'steady',
    },
    checklist: [
      'Keep your Freelance Tax Reserve untouched until final freelance taxes are filed.',
      'Redirect excess runway cash (above 3–4 months) into long-term investments or debt payoff.',
      'Cancel paid freelance software subscriptions you no longer need.',
    ],
    starterGoal: {
      name: 'Long-Term Wealth / Index Fund Jar',
      target: 5000,
      saved: 0,
      color: 'violet',
    },
    starterHabit: {
      name: 'Automate monthly SIP/savings on salary day',
      category: 'finance',
    },
  },
  {
    id: 'jobless-to-salaried',
    from: 'jobless',
    to: 'salaried',
    title: 'Between Jobs → Back to Work',
    subtitle: 'Rebuilding your emergency buffer smoothly on a fresh paycheck',
    profilePatch: {
      profession: 'salaried',
      incomeStability: 'steady',
    },
    checklist: [
      'Keep your lean survival budget for the first 2 months to refill your Emergency Fund fast.',
      'Clear any short-term debt accumulated during the gap before increasing Wants.',
      'Gradually re-enable your regular Savings Goal Jars.',
    ],
    starterGoal: {
      name: 'Refill 3-Month Emergency Cushion',
      target: 4000,
      saved: 0,
      color: 'emerald',
    },
    starterHabit: {
      name: 'Refill emergency buffer before adding new subscriptions',
      category: 'finance',
    },
  },
];
