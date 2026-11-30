<?php

// Design pictures shown on a service's own page ("Designs we build"), from public/assets/img/designs/<folder>/NN.webp.
// Key: service (item) slug. Value: the design folders to show; more than one folder adds the category chips (All, Medical, ...).
return [
    'labels' => [
        'medical' => 'Medical',
        'real-estate' => 'Real Estate',
        'restaurant' => 'Restaurant',
        'saas' => 'SaaS',
        'school' => 'School',
    ],
    'items' => [
        'business-website-development' => ['medical', 'real-estate', 'restaurant', 'saas', 'school'],
        'hospital-clinic-management-system' => ['medical'],
        'real-estate-management-platform' => ['real-estate'],
        'restaurant-management-system' => ['restaurant'],
        'saas-custom-software-development' => ['saas'],
        'school-educational-management-system' => ['school'],
    ],
];
