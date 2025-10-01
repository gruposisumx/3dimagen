const express = require('express');
const router = express.Router();
const supabase = require('../lib/supabase');

// Get user generations
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const offset = (page - 1) * limit;

    const { data, error } = await supabase
      .from('generations')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({ error: 'Failed to fetch generations' });
    }

    res.json(data);
  } catch (error) {
    console.error('Get generations error:', error);
    res.status(500).json({ error: 'Failed to fetch generations' });
  }
});

// Save generation
router.post('/', async (req, res) => {
  try {
    const { userId, type, prompt, imageUrl, settings } = req.body;

    if (!userId || !type || !prompt) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const { data, error } = await supabase
      .from('generations')
      .insert({
        user_id: userId,
        type,
        prompt,
        image_url: imageUrl,
        settings: settings || {},
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({ error: 'Failed to save generation' });
    }

    res.json(data);
  } catch (error) {
    console.error('Save generation error:', error);
    res.status(500).json({ error: 'Failed to save generation' });
  }
});

// Delete generation
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const { error } = await supabase
      .from('generations')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({ error: 'Failed to delete generation' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Delete generation error:', error);
    res.status(500).json({ error: 'Failed to delete generation' });
  }
});

module.exports = router;