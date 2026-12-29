# 03 — Canonical Route & Navigation Registry

## 1. Registry contract

The repository router is the runtime source for path strings. This document defines canonical product ownership and page IDs. Before implementation, developers must export the actual route inventory and map each row below to the existing path. Do not create duplicate routes to match illustrative names.

Every route record must include: page ID, canonical path, owning module, authentication requirement, required permission, entry points, parameters, deep-link behavior, back behavior, and loading/empty/error/unauthorized/deleted states.

## 2. Canonical page families

| Family | IDs / pages | Owner |
|---|---|---|
| Account | Registration, Login, Verification, Recovery, Session | Identity |
| Settings | S00–S13 and subpages | Settings |
| Profile | Main Profile, About editors, Photo/Cover editors, My Content | Profile |
| Home | Home, Feed, Create Post, Story creation/viewer | Social |
| Content | Post detail, Photo/Album, Media viewer, Story Archive/Highlights | Social Content |
| Connections | Friends hub, requests, lists, suggestions, blocked accounts | Connections/Safety |
| Messages | Inbox, conversation, new message, group, channel, media, call flows | Messages |
| Notifications | N01–N05 | Notifications |
| Education | E00–E09 and E09 subpages | Education |
| Designer | D00–D10 | Designer |
| Administration | Owner, Super Admin, Admin, Moderator workspaces | Administration |

## 3. Known canonical Settings routes

These IDs are fixed and must not be reassigned:
- S09 — General Preferences
- S09.5 — Language
- S09.6 — Region, Date & Time

Other Settings IDs S00–S13 and their subpages follow the existing Settings Blueprint. The route registry must not create a second Settings owner for a setting already owned elsewhere.

## 4. Messages navigation

Messages is a top-level product area. Inbox, direct conversation, group conversation, channel, message requests, media center, call controls and call history are nested within Messages. Calling is not a separate top-level module and there is no global Calls bottom-navigation item. Incoming call links open the relevant Messages call state after authentication and authorization.

## 5. More Menu

Approved constraints:
- Education remains available.
- Designer remains available.
- Developer and Tools are excluded.
- Dashboard and Subscription Management are excluded.
- Owner/Admin workspaces are not ordinary user menu items.
- Do not add Groups as a separate module, Reels, Marketplace, Pages, Events or Challenges without approval.

The exact item order and any other entries must be reconciled against the latest approved app inventory before implementation; no new product module may be invented to fill space.

## 6. Profile navigation constraints

- One canonical profile route supports owner and visitor modes.
- Identity links from Feed, comments, stories, messages, notifications, search and member lists open the same profile route.
- Preserve origin route and scroll position; Back returns to the origin.
- Profile Add menu is exactly Story, Post, Text.
- Create Post and Story entry points are Home-based; Album creation is through Photos.

## 7. Deep-link authorization

Resolve a deep link only after authenticating and rechecking current resource permissions. Check block state, audience, membership, expiry and deletion. Never trust a resource ID or previously issued URL as authorization. Unauthorized or stale targets show a neutral unavailable state without disclosing hidden-resource existence.

## 8. Navigation acceptance tests

Test every route by: in-app entry, direct URL, deep link, Back, refresh, signed-out access, wrong role, blocked relationship, deleted/expired target, and offline/retry. Confirm one canonical route per page and no duplicate settings or calling routes.
