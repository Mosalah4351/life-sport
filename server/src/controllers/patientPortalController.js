const PatientPortalService = require('../services/PatientPortalService');

exports.getPortalData = async (req, res) => {
  try {
    const data = await PatientPortalService.getPortalData(req.user._id);
    
    res.status(200).json({
      status: 'success',
      data
    });
  } catch (err) {
    const statusCode = err.message.includes('not found') ? 404 : 500;
    res.status(statusCode).json({
      status: 'error',
      message: err.message
    });
  }
};
