# How AI is used in Mutualzz

_Last updated: December 12, 2026_

Mutualzz is built by one person: me. Before Mutualzz, I built websites, Discord bots, and Java plugins and mods without AI. You can read more about my background on the [About](/about) page.

For the first one to two years, I built the app entirely on my own. The foundation, meaning the architecture, the server, the gateway and the core features, was written by me before I used any AI tools.

Later, I started using Claude, an AI coding assistant, to help me build features and optimize the app faster. As a solo developer, I'm up against apps built by whole teams. AI lets me keep up without burning out or letting Mutualzz fall behind.

## What this means in practice

- I read and understand every change before it ships. Nothing goes in unreviewed.
- I test and debug features myself to make sure they actually work.
- AI helps me write code faster. I still make the decisions about what Mutualzz is and how it works.

## What AI is not used for

- Your messages and personal data are never sent to an AI chatbot, and nothing you share is ever used to train an AI.
- Artwork and visual assets are not AI-generated.
- Your data is never sold to anyone. See the [Privacy Policy](/privacy) for details.

## Automatic safety checks

Most social apps automatically check uploads to keep their platforms safe. Mutualzz does too, and I'd rather tell you than leave it buried in a policy. Two features use AI models, and neither one generates anything.

- **Upload safety filter:** images and videos you upload are checked by an automatic safety filter, an AI model that runs on Mutualzz's own servers. Your files never leave Mutualzz for this, and the filter doesn't learn from them. When it's unsure, it doesn't decide on its own: the upload is held for a person on the Mutualzz team to review.
- **Age check:** only if you turn on NSFW content, our age check provider Didit uses AI to estimate your age from a selfie. Mutualzz never receives the selfie, only whether you passed. We ask Didit to delete the check right after, and Didit is set not to use it to train its AI. Didit may keep limited security records for a while, as its [Verification Privacy Notice](https://didit.me/terms/verification-privacy-notice/) explains.

## The code is public

Mutualzz's source code is public, so you can read it and judge it for yourself. I care about communities, so anyone is welcome to contribute by forking the code and opening a pull request. Contributors are credited for their merged work. See the code on [git.mutualzz.com](https://git.mutualzz.com/mutualzz).

I'd rather be upfront about this than hide it. If you have questions, reach out at [contact@mutualzz.com](mailto:contact@mutualzz.com).
