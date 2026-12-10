<?php

return [

    /*
    | A student may cancel a booking only while the course starts in more than
    | this number of hours. Administrators can override the rule.
    */
    'cancellation_hours' => (int) env('BOOKING_CANCELLATION_HOURS', 24),

];
