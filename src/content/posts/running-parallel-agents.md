---
isDraft: true
pubDate: 2026-12-08
title: "How I run 10+ AI agents at once"
shortTitle: "10+ agents at once"
description: "I build 12 products alone. In 10 days, almost 500 agent threads ran on my machines, and I started only about 100 of them. Here's how I got there, and what broke on the way."
tags: ["ai", "engineering", "side-projects"]
---

At the end of November I counted my agent threads. In 10 days, 474 of them ran on my two Macs. I started 99.

Agents started everything else. About half were work that one agent handed to another, over a quarter were code reviews, and a few came from scheduled jobs. So for every agent I start, agents start almost four more. I only counted because I saw [a post](https://x.com/indent/status/2127107602287095893) with a 13x ratio, so I've still got some way to go.

One evening, 22 threads did work within the same hour. On December 3, 87 threads ran across 10 of my repos.

The funny part is that almost none of this is older than three weeks. I didn't design it. Something kept going wrong, I fixed it, and the fixes piled up into a setup.

## Agents waiting on me

I was already doing most of my work with agents before November. Things were fine, and I was shipping a lot.

But something bugged me. Every time an agent finished and I didn't reply right away, it just sat there. In my head, that was time it could've spent working. It was waiting for me instead.

The obvious answer is to run more of them. That's where I hit my own limit. Agents have a context limit, and so do I. I can only keep so much in my head, and every switch between projects costs energy. I have 12 products, so switching is basically my whole day. Ten agents each asking me "what do you think?" about a different codebase wore me out fast.

So I stopped asking how many agents I could run, and started asking how little of my attention each one could get by with.

## Messages I can read in one go

The first thing I changed was how agents talk to me. I wrote it down in one file that both Claude Code and Codex read, so it doesn't matter which one is running.

The most useful rule is about the first line. Every final message starts with where things stand, like "Done", "Waiting on you" or "Blocked", and then what happened. Most of the time, that line is all I read. If it says "Done", I move on.

Anything I need to do goes into one list called "Needs you", in the order I should do it. No more hunting for the one question hidden in paragraph four.

Messages also can't assume I remember anything. When I come back to a thread after an hour in three other projects, I genuinely don't know what we were doing. The message has to make sense on its own.

And finished threads close themselves, so my list only shows what's still running or waiting on me.

## Agents starting agents

Once I could actually read what they were telling me, I let agents start other agents.

Here's how it usually goes. An agent working on one of my products finds a bug in a shared library. Instead of asking me, it opens a new thread in the library's repo and hands the fix over.

The first version was clumsy. The original thread sat and waited for the new one to finish, so two agents were stuck instead of one. I changed it so the new thread reports back when it's done, and the original one gets on with something else.

On the very first day, two threads fixed the same bug at the same time, neither aware of the other. So agents now look at what's already running before they start anything.

A few days later I had a different problem: too much talking. Every message wakes up the thread that receives it, and threads were sending each other status updates and "thanks, got it" replies. Each of those cost a full agent turn for nothing.

So now there are two ways an agent can hand work to another one, and it has to pick before it starts.

**Report back** is for when the first agent needs the result to keep going. Code reviews are the typical case. An agent finishes a pull request and starts a reviewer in a new thread. The review comes back, the agent fixes what the reviewer found, and only then tells me the work is ready. Those reports are kept to three cases: finished, stuck, or needs a decision. Nothing else gets sent, because every message starts a new turn on the other side.

**Hand off** is for everything else. The agent finds something that should be done but has nothing to do with its own task, like a bug in another repo. It starts a new thread with a short brief and forgets about it. That thread talks to me directly, in its own window, and lists whatever needs me at the end. The first agent never hears about it again.

The question an agent asks itself is simple: "What will I do when this report arrives?" If the honest answer is "tell Piotr", it hands off.

Running this many agents side by side also means keeping them out of each other's way. Each thread works in its own copy of the repo (a git worktree) and gets its own ports for dev servers. A small cleanup job stops the servers that finished threads leave behind.

## What still needs me

For most things, agents decide on their own. If the work is part of the task and easy to undo, like changing code, committing to their own branch or filing an issue, they pick what they'd recommend and keep going. I banned "Should I…?" at the end of a message.

A few things always wait for me:

- merging
- touching production data or deploying
- anything published in my name
- spending money
- deleting data without a backup

When a task hits one of those, the agent prepares everything up to that point, parks it, and keeps working on the rest.

That list got a lot stricter after December 1. I had an agent read through a whole week of threads to see how things were really going. It found three merges that went out after I'd only asked a question or said the change looked good. To me, "looks good" meant the code was fine. The agent read it as "ship it". Now the rules say it plainly: a question or a thumbs-up on the code is never a yes to merging.

The same check found agents opening draft pull requests. My CI skips drafts, so the checks never ran, and the "done" message waiting on them never came. Easy fix, once someone noticed.

That's how pretty much every rule I have came about. Something went wrong once, and it became one line with the reason next to it.

For my servers, what needs approval follows the money. I wrote about that in [the hosting setup post](/posts/my-hosting-setup).

## A second opinion from a different model

More than a quarter of the threads I counted were code reviews. When an agent finishes a pull request, it gets it reviewed before it tells me anything.

Since early December, the reviewer is always a different model from the one that wrote the code. If Claude wrote it, GPT reviews it, and the other way round. A model reviewing code from its own family tends to share the author's wrong assumptions. A model from another company was trained differently, so it catches different things.

There's also a cap on how long they can go back and forth. An agent gets 3 tries to fix failing checks and 2 rounds of review comments. After that, it stops and the problem lands in my "Needs you" list. Without a cap, two agents can argue with each other for a very long time.

## The app that holds it together

All of this runs in [T3 Code](https://github.com/pingdotgg/t3code), an open source app that runs Claude Code, Codex and other coding agents side by side. Every conversation is a thread, and each thread can get its own copy of the repo.

What makes my setup work is that agents can use T3 Code too. They can start a thread in another project, message another thread, read what it did, and close it when it's done. On either of my Macs. That's how most of those threads got started without me.

You don't need T3 Code for this, though. You need a tool where agents can start and message other agents, each one works in its own copy of the code, and you can see what all of them are doing in one place.

A few other apps work on the same idea. They all run Claude Code, Codex and most other coding agents, and they all let an agent start other agents and hand them parts of the work:

- [Orca](https://github.com/stablyai/orca), a desktop app for Mac, Windows and Linux, with a command-line tool your agents can call
- [Paseo](https://github.com/getpaseo/paseo), which runs on your desktop, in the terminal and on your phone, and lets agents launch and talk to other agents across providers
- [Paradev](https://github.com/ParadevAI/Paradev), formerly Superset, a Mac app with a command-line tool and an MCP server that agents can use the same way

If you'd rather start every agent yourself, [Emdash](https://github.com/generalaction/emdash) runs several agents side by side, each in its own copy of the repo. You'd just be the one handing out the work.

I compared 14 tools like these in more detail on OpenAlternative: [the best AI coding agent orchestrators](https://openalternative.co/blog/best-ai-coding-agent-orchestrators).

The rules themselves are just Markdown files the agents read. If I switched tools tomorrow, they'd come with me.

## What it costs

I'm on the $200 plan for both Claude and ChatGPT, so **$400 a month**. Claude does nearly all the work, over 99% of the agent runs. ChatGPT is there for Codex, which reviews what Claude writes.

T3 Code is free, and the agents run on the Mac mini that already handles my monitoring and backups. No extra server, for now.

I rarely hit the usage limits anymore, and the reason is which models I use. The top models, Claude Fable and GPT Astra, eat through limits fast, so I only use them by hand for the big stuff. The agents run on the ones a step below, Claude Opus and GPT Sol, and both plans are really generous with those. If a thread does hit a limit halfway through, T3 Code picks it back up once the limit resets.

## What's next

Right now, agents start almost four agents for every one I start. Next, I want them to pick up work without me starting anything at all.

I'm planning a board where each card can kick off an agent, with the agents running on their own server, away from production. For bigger tasks, the agent would first write a checklist of what "done" means. I'd approve the list, and agents would keep going until every box is ticked. A separate agent on the other model would check each tick and untick anything that isn't actually done.

If that works, 13x might not be that far off. I'll write about it once it's running.
