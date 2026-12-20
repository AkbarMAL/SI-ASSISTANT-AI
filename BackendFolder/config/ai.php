<?php

return [
    'connect_timeout' => (int) env('AI_CONNECT_TIMEOUT', 10),
    'request_timeout' => (int) env('AI_REQUEST_TIMEOUT', 90),

    'providers' => [
        'openai' => [
            'active' => (bool) env('AI_OPENAI_ENABLED', false),
            'name' => 'OpenAI',
            'models' => [
                'gpt-6.2-sol' => [
                    'active' => (bool) env('AI_OPENAI_GPT_6_2_SOL_ENABLED', true),
                    'name' => 'GPT 6.2 Sol',
                    'capabilities' => [
                        'text_input' => true,
                        'text_output' => true,
                        'streaming' => false,
                    ],
                    'context_window' => 1050000,
                    'max_output_tokens' => 128000,
                ],
                'gpt-6.3-astra' => [
                    'active' => (bool) env('AI_OPENAI_GPT_6_3_ASTRA_ENABLED', true),
                    'name' => 'GPT 6.3 Astra',
                    'capabilities' => [
                        'text_input' => true,
                        'text_output' => true,
                        'streaming' => false,
                    ],
                    'context_window' => 1050000,
                    'max_output_tokens' => 128000,
                ],
            ],
        ],
    ],
];
