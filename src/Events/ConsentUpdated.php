<?php

namespace Modules\CookieConsent\Events;

/** The visitor answered, or changed their answer. Listen to it to keep a record of consent. */
class ConsentUpdated
{
    /** @param array<string, bool> $choices the optional categories, accepted or not */
    public function __construct(public array $choices) {}
}
