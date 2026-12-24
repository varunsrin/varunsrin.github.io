---
title: Seven Weird Tricks to Avoid Getting Hacked
description: A 2020 guide to protecting personal accounts, covering email recovery, SIM swaps, security keys, browser extensions, phones and home networks.
date: 2020-07-22
tags: [security]
---

Once upon a time making money by being evil online meant going after big companies. Today, you can make more by going after individual people. We all have bank accounts and social security numbers online that can be stolen and resold. Attackers make hundreds of dollars on this information and sometimes even [millions](https://www.wsj.com/articles/he-thought-his-phone-was-secure-then-he-lost-24-million-to-hackers-11573221600).

You don't have to be a celebrity to be a profitable target. We're all becoming valuable to hackers, whether we realize it or not. Here are a few steps that you can take to protect yourself:

## 1. Use Gmail with Advanced Protection.

Your email can compromise everything that you own online. Use Gmail with [Google Advanced Protection](https://landing.google.com/advancedprotection/), nothing else is as secure. This means that you can't use third-party apps like Superhuman. That sucks, but your email is only as secure as its weakest link and you don't want anything weaker than Google. Set up a [recovery email address](https://support.google.com/accounts/answer/183723) which also has Advanced Protection.

## 2. Lock down your phone number.

Phone numbers are often used to recover accounts. This is bad because attackers can [take over your number and then your accounts](https://blog.coinbase.com/on-phone-numbers-and-identity-423db8577e58) with a SIM swap attack. It [happened to Jack Dorsey](https://www.cnbc.com/2019/09/06/hack-of-jack-dorseys-twitter-account-highlights-sim-swapping-threat.html), and it will happen to you too. Set up a Google Voice or Google Fi number for when accounts need phone numbers. If you can't, call your carrier, tell them you're a high-risk person, and ask them to block number porting. This isn't foolproof, but its better than nothing.

## 3. Use Chrome and disable most extensions.

A good browser can protect you from certain attacks. Google Chrome isn't the fastest or most battery efficient browser, but it is the most secure. If you want to be safe, use it. The [UBlock Origin](https://chrome.google.com/webstore/detail/ublock-origin/cjpalhdlnbpafiamejdnhcphjbkeiagm?hl=en) and [Privacy Badger](https://chrome.google.com/webstore/detail/privacy-badger/pkehgijcmpdhfbdbbnkijodmdjhbjlgp?hl=en-US) extensions will add updated lists of bad websites to block.  Be very careful with other extensions. Attackers can compromise extensions and take over your browser. Only trust extensions from companies that have a strong history of security. If in doubt, don't use it.

## 4. Use security keys, reset your passwords, and turn off third-party apps.

Set up [Last Pass](https://www.lastpass.com/) or [1Password](https://1password.com/) on all your devices[^1] and buy 3 security keys from [YubiCo](https://www.yubico.com/). Install [Google Authenticator](https://apps.apple.com/us/app/google-authenticator/id388497605) on your phone. Make a list of every account that you use to talk to people, store documents, or move money. If in doubt, include it.

Change passwords to randomly generated ones using your password manager. Next, turn on two-factor authentication and add each security key.  If security keys aren't supported, use Google Authenticator. If you have no choice but to use a phone number, make sure its the Google Fi / Google Voice number we set up earlier.  Two Factor Authentication is annoying at first, but if you don't set it up [hackers will do it for you](https://krebsonsecurity.com/2020/06/turn-on-mfa-before-crooks-do-it-for-you/). And you won't like that at all.

Keep one security key on your person, one key at home, and one in a secure place somewhere else.  If you use Google Authenticator, you'll have to save TOTP recovery codes in case you lose your phone.  Treat them like passwords and store them safely [^2].

If your account allows third-party apps, handle them the same way you would browser extensions. It's OK for an app to use "Sign In with Twitter", but not OK for it to post on your behalf. Even an innocuous tweet scheduling app can bypass all your security measures. Turn them off for [Facebook](https://www.facebook.com/settings?tab=applications), [Twitter](https://twitter.com/settings/applications), and any other account that allows third-party apps.

## 5. Lock down your smartphone.

Use an iPhone if you can. Its application model is more restrictive and it has fewer surface areas to defend. Go through your app permissions on iOS[^3] or [Android](https://support.google.com/googleplay/answer/6270602?hl=en). If you see something that doesn't make sense, turn it off. A game shouldn't need access to your contacts list, for example.

## 6. Use a router from Google or Amazon or Apple.

Routers are [vectors for attack](https://krebsonsecurity.com/2015/02/spam-uses-default-passwords-to-hack-routers/) and are often set up with default passwords or outdated firmware.  Use a router made by [Google](https://store.google.com/us/product/nest_wifi), [Amazon](https://www.amazon.com/Introducing-eero-mesh-WiFi-system-3-pack-/dp/B07WMLPSRL), or Apple and save yourself a lot of hassle. Set up a separate guest network for friends and devices you [shouldn't trust](https://www.ftc.gov/news-events/blogs/business-blog/2017/02/what-vizio-was-doing-behind-tv-screen) like Smart TV's. For extra credit, use [Little Snitch](https://obdev.at/products/littlesnitch/index.html) to keep a closer eye on Mac apps.

## 7. Use Zoom on your phone or tablet.

Zoom on Mac OS has caused serious issues like [zoom bombing](https://krebsonsecurity.com/2020/04/war-dialing-tool-exposes-zooms-password-problems/), [video snooping](https://cve.mitre.org/cgi-bin/cvename.cgi?name=CVE-2019-13450), and [remote code execution](https://medium.com/bugbountywriteup/zoom-zero-day-4-million-webcams-maybe-an-rce-just-get-them-to-visit-your-website-ac75c83f4ef5). Zoom is turning over [a new security leaf](https://blog.zoom.us/ceo-report-90-days-done-whats-next-for-zoom/), but you can't fix a codebase overnight. It's also attracting  attention from hackers as it becomes one of the most installed pieces of software. Using Zoom on your phone or tablet reduces the risk of compromise. You can also do one better and start using Google Meet instead.

*Thanks to [Philip Martin](https://twitter.com/SecurityGuyPhil) and [Rob Witoff](https://twitter.com/rwitoff) for helping with drafts of this post.*

-----

[^1]: It's important that you know how to recover this if you ever forget your password.
[^2]: It's a good idea to save them in a secure place separate from your passwords. You can write them down and save them in a safe physical location.
[^3]: Go to Settings, scroll down to the app, and select it.
