const express = require('express');
const Contact = require('../models/Contact');
const { sendEmail } = require('../utils/email');
const { protect, authorize } = require('../middleware/auth');
const config = require('../config');

const router = express.Router();

// @desc    Submit contact form
// @route   POST /api/v1/contact
// @access  Public
router.post('/', async (req, res) => {
  try {
    const { name, email, message, phone, subject } = req.body;

    // No validation - accept any data

    // Create contact submission
    const contact = await Contact.create({
      name,
      email,
      message,
      phone: phone || undefined,
      subject: subject || 'General Inquiry',
      status: 'new'
    });

    // Send email notification to admin
    try {
      const adminEmail = 'admin@templegram.in'; // From the screenshot
      const emailSubject = `New Contact Form Submission: ${subject || 'General Inquiry'}`;
      
      const emailMessage = `
        You have received a new contact form submission from Temple Gram website.
        
        Contact Details:
        - Name: ${name}
        - Email: ${email}
        ${phone ? `- Phone: ${phone}` : ''}
        - Subject: ${subject || 'General Inquiry'}
        
        Message:
        ${message}
        
        Submitted on: ${new Date().toLocaleString()}
      `;

      const htmlMessage = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #ff6b35;">New Contact Form Submission</h2>
          <p>You have received a new contact form submission from Temple Gram website.</p>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #333; margin-top: 0;">Contact Details:</h3>
            <ul style="list-style: none; padding: 0;">
              <li style="margin: 10px 0;"><strong>Name:</strong> ${name}</li>
              <li style="margin: 10px 0;"><strong>Email:</strong> <a href="mailto:${email}">${email}</a></li>
              ${phone ? `<li style="margin: 10px 0;"><strong>Phone:</strong> <a href="tel:${phone}">${phone}</a></li>` : ''}
              <li style="margin: 10px 0;"><strong>Subject:</strong> ${subject || 'General Inquiry'}</li>
            </ul>
          </div>
          
          <div style="background-color: #fff; padding: 20px; border-left: 4px solid #ff6b35; margin: 20px 0;">
            <h3 style="color: #333; margin-top: 0;">Message:</h3>
            <p style="white-space: pre-wrap; line-height: 1.6;">${message}</p>
          </div>
          
          <p style="color: #666; font-size: 14px; margin-top: 20px;">
            Submitted on: ${new Date().toLocaleString()}
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <p style="color: #999; font-size: 12px;">
            This is an automated notification from Temple Gram Contact Form.
          </p>
        </div>
      `;

      await sendEmail({
        email: adminEmail,
        subject: emailSubject,
        message: emailMessage,
        html: htmlMessage
      });

      console.log(`Contact form email sent to admin for submission: ${contact._id}`);
    } catch (emailError) {
      // Log email error but don't fail the request
      console.error('Error sending contact form email:', emailError);
    }

    // Send confirmation email to user
    try {
      const confirmationMessage = `
        Thank you for contacting Temple Gram!
        
        We have received your message and will get back to you as soon as possible.
        
        Your message:
        ${message}
        
        Our team typically responds within 24-48 hours.
        
        Best regards,
        Temple Gram Team
        
        ---
        Contact Information:
        Email: admin@templegram.in
        Phone: 1800-453-6744
        Address: New Delhi, India
      `;

      const confirmationHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #ff6b35;">Thank You for Contacting Temple Gram!</h2>
          <p>Hello ${name},</p>
          <p>We have received your message and will get back to you as soon as possible.</p>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #333; margin-top: 0;">Your Message:</h3>
            <p style="white-space: pre-wrap; line-height: 1.6;">${message}</p>
          </div>
          
          <p>Our team typically responds within 24-48 hours.</p>
          
          <div style="background-color: #fff; padding: 20px; border: 1px solid #eee; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #333; margin-top: 0;">Our Contact Information:</h3>
            <ul style="list-style: none; padding: 0;">
              <li style="margin: 10px 0;"><strong>Email:</strong> <a href="mailto:admin@templegram.in">admin@templegram.in</a></li>
              <li style="margin: 10px 0;"><strong>Phone:</strong> <a href="tel:18004536744">1800-453-6744</a></li>
              <li style="margin: 10px 0;"><strong>Address:</strong> New Delhi, India</li>
            </ul>
          </div>
          
          <p>Best regards,<br><strong>Temple Gram Team</strong></p>
        </div>
      `;

      await sendEmail({
        email: email,
        subject: 'Thank You for Contacting Temple Gram',
        message: confirmationMessage,
        html: confirmationHtml
      });

      console.log(`Confirmation email sent to user: ${email}`);
    } catch (emailError) {
      // Log email error but don't fail the request
      console.error('Error sending confirmation email:', emailError);
    }

    res.status(201).json({
      success: true,
      message: 'Your message has been sent successfully. We will get back to you soon!',
      contact: {
        id: contact._id,
        name: contact.name,
        email: contact.email,
        subject: contact.subject,
        status: contact.status,
        createdAt: contact.createdAt
      }
    });
  } catch (error) {
    console.error('Contact form error:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Error submitting contact form. Please try again later.'
    });
  }
});

// @desc    Get all contact submissions (Admin only)
// @route   GET /api/v1/contact
// @access  Private/Admin
router.get('/', protect, authorize('admin', 'moderator'), async (req, res) => {
  try {
    const { status, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    
    // Build query
    const query = {};
    if (status) {
      query.status = status;
    }
    
    // Pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Sorting
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;
    
    // Get contacts
    const contacts = await Contact.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limitNum)
      .populate('repliedBy', 'firstName lastName email');
    
    // Get total count
    const total = await Contact.countDocuments(query);
    
    res.status(200).json({
      success: true,
      count: contacts.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      contacts
    });
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving contact submissions'
    });
  }
});

// @desc    Get single contact submission (Admin only)
// @route   GET /api/v1/contact/:id
// @access  Private/Admin
router.get('/:id', protect, authorize('admin', 'moderator'), async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id)
      .populate('repliedBy', 'firstName lastName email');
    
    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact submission not found'
      });
    }
    
    res.status(200).json({
      success: true,
      contact
    });
  } catch (error) {
    console.error('Get contact error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving contact submission'
    });
  }
});

// @desc    Update contact status (Admin only)
// @route   PUT /api/v1/contact/:id/status
// @access  Private/Admin
router.put('/:id/status', protect, authorize('admin', 'moderator'), async (req, res) => {
  try {
    const { status, adminNotes } = req.body;
    
    const updateData = {};
    if (status) {
      updateData.status = status;
      if (status === 'replied') {
        updateData.repliedAt = new Date();
        updateData.repliedBy = req.user.id;
      }
    }
    if (adminNotes !== undefined) {
      updateData.adminNotes = adminNotes;
    }
    
    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: false }
    ).populate('repliedBy', 'firstName lastName email');
    
    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact submission not found'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Contact status updated successfully',
      contact
    });
  } catch (error) {
    console.error('Update contact status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating contact status'
    });
  }
});

// @desc    Delete contact submission (Admin only)
// @route   DELETE /api/v1/contact/:id
// @access  Private/Admin
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const contact = await Contact.findByIdAndDelete(req.params.id);
    
    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact submission not found'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Contact submission deleted successfully'
    });
  } catch (error) {
    console.error('Delete contact error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting contact submission'
    });
  }
});

module.exports = router;

