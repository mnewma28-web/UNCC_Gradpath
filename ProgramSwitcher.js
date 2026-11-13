import javax.swing.*;

public class GradDropdown {
    public static void main(String[] args) {
        JFrame frame = new JFrame("Select Graduate Program");
        frame.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        frame.setSize(300, 160);
        frame.setLayout(new java.awt.FlowLayout());

        String[] programs = {"Computer Science", "MBA", "Data Science", "Engineering", "PhD"};
        JComboBox<String> dropdown = new JComboBox<>(programs);
        JButton button = new JButton("Submit");

        button.addActionListener(e -> 
            JOptionPane.showMessageDialog(frame, "Selected: " + dropdown.getSelectedItem())
        );

        frame.add(new JLabel("Select your program:"));
        frame.add(dropdown);
        frame.add(button);
        frame.setLocationRelativeTo(null);
        frame.setVisible(true);
    }
}