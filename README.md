# FIFO Airplane Boarding Simulation

2013 Systems Engineering Senior Design Project at the University of Pennsylvania. On a team of 4 systems engineers, I was the only person with a computer science minor and took ownership of the code development.   
I first wrote a model in Matlab and then built a more robust simulation in Java with object-oriented classes.     

This code simulates an airplane boarding process and allowed us to test different boarding methods (or processes).  
The code takes an input of boarding method (ex. back to front), generates a large number of simulations of humans boarding an airplane, and outputs an average time for that boarding method.  
We included factors that usually slow down the process such as family groups boarding together and stowing carryon luggage.   
I also created a visualization tool to show one instance of boarding method for demonstration purposes.   

The Java in this folder is no longer runnable in its current form as some Java APIs are now deprecated (ex. JApplet), so I left it untouched.   
I finally revisited it in December 2026 and ported it to TypeScript so it runs in a browser again.

## Web version

The port lives in [`web/`](web/) and is a faithful replica of the 2013 model, quirks included.

- **Watch One Run** animates a single boarding, like the original applet, with a second plane beside it that colors every seat by when its group boards.
- **Compare Methods** runs many boardings per method and ranks the average times. It starts on the 8 methods from the 2013 report with 3,000 runs each, as the report did, and the method names follow the report.

To run it locally:

```
cd web
npm ci
npm run dev
```

The port was checked against the original Java and against the numbers in the 2013 report. [`web/LEARNING.md`](web/LEARNING.md) covers how it was checked, which parts of the 2013 model were kept on purpose, and a step delay value where the report and the code disagree.

A GitHub Action (`.github/workflows/deploy.yml`) builds the site and publishes it to the `deploy` branch for static hosting.  
