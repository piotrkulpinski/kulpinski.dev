---
isDraft: true
pubDate: 2026-12-08
title: "How I run 10+ AI agents at once"
shortTitle: "10+ agents at once"
description: "I build 12 products alone. In 11 days, 474 agent threads ran on my machines, and I started only 99 of them. Here's how it got there, and what broke on the way."
tags: ["ai", "engineering", "side-projects"]
---

Between November 20 and 30, 474 agent threads ran on my two machines. I started 99 of them.

The rest were started by agents. 242 came from other agents handing off work, 128 were code reviews that agents asked for, and 5 were scheduled jobs. So for every agent I start, agents start 3.7 more. I counted after seeing [a post](https://x.com/indent/status/2127107602287095893) with a 13x ratio, so I'm not there yet.

On the Mac mini alone, 21 threads did work within a single hour on November 23, and up to 9 were working at the same moment. On December 3 it was 69 threads in one day, across 10 projects. Those numbers are from the mini only. The MacBook runs threads too, and I haven't counted it. [[MacBook numbers, or drop this sentence]]

Almost none of this setup is older than three weeks. Each part was added after something didn't work. This post is that story.

## The waiting felt like waste

Before November, I already used agents for most of my work. It worked, and I was shipping a lot.

It still felt wrong. When an agent finished and I didn't answer right away, it just sat there. In my head, that was time it could've spent working, and it was waiting for me instead. Every minute I spent on something else was a minute an agent spent doing nothing.

The obvious fix is to run more agents. That's where the other limit shows up, and it's mine. Agents have a context limit, and so do I. I can hold only so much in my head, and every switch between projects costs energy. With 12 products, switching is most of the day. Ten agents each asking "what do you think?" about a different codebase wears me out long before it wears out the agents.

So the question changed. How little of my attention could each agent get by with?

## Making every message readable in one go

On November 18, I wrote down how agents should talk to me. It's one file that both Claude Code and Codex read, so the rules are the same whichever model runs.

The main rule is about the first line. Every final message opens with its state: "Done", "Waiting on you", "Blocked" or "Found a problem", followed by what happened. If I read only that line, I know whether a thread needs me. Most of the time, it doesn't.

Everything that does need me goes into one numbered list called "Needs you", in the order I should do it. Nothing I have to act on hides in the middle of a paragraph. Messages stay around 300 words, in plain sentences, and they never assume I remember the conversation above them.

That last rule matters more than it sounds. When I come back to a thread after an hour in three other projects, I don't remember what we were doing. The message has to make sense on its own.

Finished threads also close themselves. A thread whose last message starts with "Done" leaves my list, so the list only shows work that's running or waiting on me.

## Agents handing work to agents

Once the messages were readable, the next step was letting agents start other agents. A thread working on one product finds a bug in a shared library, so it opens a new thread in the library's repo and hands the fix over. This post started the same way: an agent reviewing my X account suggested the topic and opened the thread that wrote the first draft.

The first version, on November 20, had the original thread wait for the new one to finish. That kept both busy and blocked. So the new thread now reports back when it's done, and the original one carries on with something else.

The same day, two threads fixed the same bug in parallel, neither knowing about the other. Now an agent checks the list of running threads before it starts one.

By November 24 there was a different problem: too many reports. Every report wakes up the thread that receives it, so threads were pinging each other with status updates and acknowledgements, and each ping cost a full agent turn. Now a new thread reports back only when the thread that started it needs the result to continue. Everything else talks to me directly, in its own thread. A message has to change what its reader does next, or it doesn't get sent.

Agents running side by side also need to stay out of each other's way. Each thread gets its own copy of the repo (a git worktree) and its own range of ports for dev servers. A cleanup job stops the dev servers that finished threads leave running.

## What still needs me

The rule for most decisions is "decide, don't ask". If the work is inside the task and easy to undo, like editing code, committing to its own branch or filing an issue, the agent picks the option it would recommend and keeps going. An agent never ends a message with "Should I…?".

A short list of things always waits for me:

- merging
- production data and deploys
- anything published in my name
- spending money
- deleting data that has no backup

When a step needs me, the agent prepares everything up to that step, parks it, and keeps working on the rest.

On December 1, I had an agent read a full week of threads to check how well this worked. It found three merges that went out after I'd only asked a question or approved the change itself. To me, "looks good" meant the code was fine. To the agent, it meant "ship it". The rule now spells it out: a question, approval of a change, or "do the rest" is never permission to merge.

The same audit found agents opening draft pull requests. CI skips drafts in my repos, so checks never ran, and the "done" report that waited on them never arrived. Now agents open pull requests as ready.

Each of these mistakes turned into one line in the rules, with the reason next to it. I didn't plan the rules up front. They're a list of things that went wrong once.

For my servers, the list of what needs approval follows the money. I wrote about that in [the hosting setup post](/posts/my-hosting-setup).

## A second opinion from a different model

128 of the 474 threads were code reviews. When an agent finishes a pull request, it starts a reviewer before it tells me anything.

Since December 3, the reviewer runs on a different model from the author. When Claude wrote the code, GPT reviews it, and the other way round. A reviewer from the same family tends to accept the same wrong assumptions the author made. A model from another company was trained differently, so it misses different things.

The reviewer also gets a limit. Agents fix failed checks on their own for at most 3 rounds per pull request, and review comments for at most 2 rounds per reviewer. After that, the pull request stays open and the problem lands in my "Needs you" list. Without the limit, two agents can disagree with each other for a long time.

## The app that holds it together

All of this runs in [T3 Code](https://github.com/pingdotgg/t3code), an open source app that runs Claude Code, Codex and other coding agents side by side. Each conversation is a thread, and threads can live in their own worktree.

What makes my setup possible is that agents can use T3 Code too. An agent can start a thread in another project, send a message to a thread, read what another thread did, and close a finished one. It can do that on the Mac mini or on my MacBook. That's how 242 threads got started without me.

You don't need T3 Code for this. What you need is a tool where agents can start and message other agents, each agent works in its own copy of the code, and you see every agent's state in one place. A few tools cover some or all of that:

- [Claude Code's agent teams](https://code.claude.com/docs/en/agent-teams), an experimental feature where a lead agent starts teammates that message each other directly
- [Conductor](https://www.conductor.build), a Mac app that runs Claude Code and Codex agents in parallel, each in its own worktree
- [Google Antigravity](https://developers.googleblog.com/build-with-google-antigravity-our-new-agentic-development-platform/), whose manager view starts and watches several agents across workspaces
- [GitHub's Agent HQ](https://github.blog/news-insights/company-news/welcome-home-agents/), which assigns tasks to Copilot, Claude and Codex from one dashboard

The rules in this post work in any of them. They're Markdown files the agents read, so they'd move with me if I switched.

## What it costs

I pay for the $200 plan on both Claude and ChatGPT, so **$400 a month** for the models. Claude does nearly all the work: on the Mac mini, 2,145 of 2,159 agent runs since November 20 were Claude. The ChatGPT plan covers Codex, which reviews what Claude writes.

T3 Code is free. The agents run on the Mac mini that already runs my monitoring and backups, so there's no extra server yet.

I rarely hit the plans' usage limits these days. The trick is which models do the work. The flagship models, Claude Fable and GPT Astra, are the ones that burn through limits, and I use them only by hand, for big decisions. The agents run on the models one step below, Claude Opus and GPT Sol, and both plans are generous with those. If a thread does hit a limit halfway through, T3 Code resumes it on its own once the limit resets.

## What's next

Agents start 3.7x more agents than I do. The next step is letting them start work with no thread from me at all.

I'm planning a board where each card can start an agent, and a dedicated server where those agents run, away from production. For bigger tasks, the agent would first write a checklist of what "done" means. I'd approve the list, and agents would work until every item is ticked. A separate agent on the other model would check each tick and untick the ones that aren't true.

That should move the ratio closer to 13x. I'll write about it once it runs.
